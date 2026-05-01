# Маселко Backend API

Backend API для системы учёта работ Маселко.

## Технологии

- Node.js + Express
- SQLite (база данных)
- JWT аутентификация
- bcrypt для хеширования паролей

## Локальная разработка

### Установка зависимостей

```bash
npm install
```

### Настройка окружения

Создайте файл `.env`:

```bash
cp .env.example .env
```

Отредактируйте `.env` по необходимости.

### Инициализация базы данных

```bash
npm run init-db
```

Это создаст базу данных и добавит тестовых пользователей:
- Администратор: `admin` / `admin123`
- Мастер: `master1` / `master123`
- Механик: `mechanic1` / `mechanic123`

### Запуск сервера

```bash
# Development режим (с автоперезагрузкой)
npm run dev

# Production режим
npm start
```

API будет доступен на `http://localhost:3000`

## API Endpoints

### Аутентификация

- `POST /api/auth/login` - Вход
- `POST /api/auth/register` - Регистрация
- `GET /api/auth/me` - Получить текущего пользователя (требует токен)

### Пользователи

- `GET /api/users` - Все пользователи (только admin)
- `GET /api/users/:id` - Пользователь по ID
- `POST /api/users` - Создать пользователя (только admin)
- `PUT /api/users/:id` - Обновить пользователя (только admin)
- `DELETE /api/users/:id` - Удалить пользователя (только admin)

### Смены

- `GET /api/shifts` - Все смены (только admin)
- `GET /api/shifts/active` - Активная смена текущего пользователя
- `GET /api/shifts/user/:userId` - Смены пользователя
- `GET /api/shifts/:id` - Смена по ID
- `POST /api/shifts/start` - Начать смену
- `PUT /api/shifts/:id/end` - Завершить смену
- `DELETE /api/shifts/:id` - Удалить смену (только admin)

### Заявки

- `GET /api/requests` - Все заявки
- `GET /api/requests/user/:userId` - Заявки пользователя
- `GET /api/requests/shift/:shiftId` - Заявки смены
- `GET /api/requests/:id` - Заявка по ID
- `POST /api/requests` - Создать заявку
- `PUT /api/requests/:id` - Обновить заявку
- `DELETE /api/requests/:id` - Удалить заявку
- `POST /api/requests/photos` - Добавить фото к заявке
- `DELETE /api/requests/photos/:photoId` - Удалить фото

## Развертывание на сервере

См. [DEPLOY.md](DEPLOY.md) для подробной инструкции.

## Структура проекта

```
backend/
├── src/
│   ├── config/
│   │   └── database.js      # Конфигурация БД
│   ├── controllers/         # Контроллеры
│   │   ├── authController.js
│   │   ├── userController.js
│   │   ├── shiftController.js
│   │   └── requestController.js
│   ├── middleware/
│   │   └── auth.js          # Middleware аутентификации
│   ├── models/              # Модели данных
│   │   ├── User.js
│   │   ├── Shift.js
│   │   └── Request.js
│   ├── routes/              # Маршруты
│   │   ├── auth.js
│   │   ├── users.js
│   │   ├── shifts.js
│   │   └── requests.js
│   ├── scripts/
│   │   └── initDb.js        # Скрипт инициализации БД
│   └── index.js             # Главный файл
├── database/                # База данных (создается автоматически)
├── .env                     # Переменные окружения
├── .env.example             # Пример .env
├── package.json
└── README.md
```

## Лицензия

ISC
