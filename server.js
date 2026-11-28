require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const twilio = require('twilio');

const app = express();
const port = Number(process.env.PORT || 3000);
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: '32kb' }));

const smsLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 3,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Слишком много запросов. Попробуйте позже.' }
});
const verifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 8,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Слишком много попыток. Попробуйте позже.' }
});

function normalizePhone(input) {
  const value = String(input || '').trim();
  if (!/^\+[1-9]\d{7,14}$/.test(value)) return null;
  return value;
}
function getVerifyClient() {
  const { TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_VERIFY_SERVICE_SID } = process.env;
  if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN || !TWILIO_VERIFY_SERVICE_SID) return null;
  return twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN).verify.v2
    .services(TWILIO_VERIFY_SERVICE_SID);
}

app.get('/api/health', (_req, res) => res.json({ ok: true, service: 'telegramma-api' }));

app.post('/api/sms/send', smsLimiter, async (req, res) => {
  const phone = normalizePhone(req.body && req.body.phone);
  if (!phone) return res.status(400).json({ error: 'Введите номер в международном формате, например +31612345678.' });
  const verify = getVerifyClient();
  if (!verify) return res.status(503).json({ error: 'SMS-шлюз не настроен. Администратор должен добавить ключи провайдера в .env.' });
  try {
    await verify.verifications.create({ to: phone, channel: 'sms' });
    return res.json({ ok: true, message: 'Код отправлен.' });
  } catch (err) {
    console.error('SMS provider error:', err.code || err.message);
    return res.status(502).json({ error: 'Не удалось отправить SMS. Проверьте номер или попробуйте позже.' });
  }
});

app.post('/api/sms/verify', verifyLimiter, async (req, res) => {
  const phone = normalizePhone(req.body && req.body.phone);
  const code = String((req.body && req.body.code) || '').replace(/\D/g, '');
  if (!phone || !/^\d{4,10}$/.test(code)) return res.status(400).json({ error: 'Неверный номер или формат кода.' });
  const verify = getVerifyClient();
  if (!verify) return res.status(503).json({ error: 'SMS-шлюз не настроен.' });
  try {
    const result = await verify.verificationChecks.create({ to: phone, code });
    if (result.status === 'approved') return res.json({ ok: true, verified: true });
    return res.status(400).json({ ok: false, verified: false, error: 'Неверный или просроченный код.' });
  } catch (err) {
    console.error('SMS verify error:', err.code || err.message);
    return res.status(400).json({ ok: false, verified: false, error: 'Неверный или просроченный код.' });
  }
});

app.use(express.static(path.join(__dirname, 'public'), { extensions: ['html'] }));
app.get('*', (req, res) => {
  if (req.path.startsWith('/api/')) return res.status(404).json({ error: 'API route not found' });
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(port, () => console.log(`Telegramma server listening on :${port}`));
