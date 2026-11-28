# Telegramma — сайт, SMS-сервер и мобильная заготовка

В архиве: исходный интерфейс в `public/`, Express-сервер с API SMS-подтверждения через Twilio Verify, PWA-манифест и конфигурация Capacitor.

## Важно
- SMS заработает после настройки реальных ключей Twilio Verify. SMS могут быть платными; аккаунт провайдера и биллинг пусть настраивает взрослый владелец проекта.
- Текущий клиент использует публичные MQTT-брокеры для сообщений. Это демонстрационный транспорт, не защищённый приватный мессенджер. Не запускайте для настоящих пользователей, пока не замените его на приватный MQTT/WebSocket с авторизацией, TLS и проверкой прав на сервере.
- APK и IPA не собраны: для APK нужна Android Studio/SDK; для IPA нужен Mac с Xcode и Apple signing. Архив содержит проектную заготовку и команды сборки, а не подписанные установочные файлы.
- Домен telegramma.su сам по себе не подключён: нужно настроить DNS, VPS/хостинг и HTTPS.

## Запуск сайта и API
Требуется Node.js 20+.

```bash
cp .env.example .env
npm install
npm start
```

Откройте http://localhost:3000. Проверка: `GET /api/health`.

## SMS-шлюз
В `.env` задайте выданные в Twilio Console значения:

```env
PORT=3000
PUBLIC_ORIGIN=https://telegramma.su
TWILIO_ACCOUNT_SID=AC...
TWILIO_AUTH_TOKEN=...
TWILIO_VERIFY_SERVICE_SID=VA...
```

Секреты храните только на сервере. API: `POST /api/sms/send` с `{ "phone": "+31612345678" }`; `POST /api/sms/verify` с `{ "phone": "+31612345678", "code": "123456" }`. Номер — международный формат E.164. Включены лимиты запросов.

## Домен и публикация
1. Настройте DNS `A`/`AAAA` домена `telegramma.su` на VPS.
2. Загрузите проект, создайте `.env`, выполните `npm install --omit=dev`.
3. Запустите `npm start` под systemd/PM2.
4. Настройте Nginx reverse proxy на `127.0.0.1:3000` по примеру `deploy/nginx-telegramma.conf` и включите HTTPS через Let's Encrypt.
5. Установите `PUBLIC_ORIGIN=https://telegramma.su`.

## Android APK
На компьютере с Android Studio и SDK:

```bash
npm install
npx cap add android
npx cap sync android
npx cap open android
```
В Android Studio: Build → Build Bundle(s) / APK(s) → Build APK(s). Для релиза настройте собственную подпись.

## iOS IPA
На Mac с Xcode и настроенной Apple Developer signing team:

```bash
npm install
npx cap add ios
npx cap sync ios
npx cap open ios
```
В Xcode выберите Team, настройте signing и выполните Product → Archive → Distribute App. Для установки нужен подходящий профиль распространения.

## Логотип
На стартовом экране самолёт перемещён выше и увеличен. Добавлены PWA-иконки. На iPhone можно добавить сайт на экран «Домой» через Safari → Поделиться → На экран «Домой».
