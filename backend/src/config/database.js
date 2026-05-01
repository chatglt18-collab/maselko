const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const dbDir = path.join(__dirname, '../../database');
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const dbPath = process.env.DB_PATH || path.join(dbDir, 'maselko.db');
const db = new Database(dbPath);

// Включаем поддержку внешних ключей
db.pragma('foreign_keys = ON');

// Инициализация таблиц
const initDatabase = () => {
  // Таблица пользователей
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      phone TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('admin', 'worker')),
      specialization TEXT,
      avatar TEXT,
      fcm_token TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Миграция: добавляем колонку specialization если её нет
  try {
    db.exec(`ALTER TABLE users ADD COLUMN specialization TEXT`);
    console.log('Добавлена колонка specialization');
  } catch (e) {
    // Колонка уже существует
  }

  // Миграция: обновляем старые роли
  try {
    db.exec(`UPDATE users SET role = 'worker' WHERE role IN ('master', 'mechanic')`);
    console.log('Роли обновлены');
  } catch (e) {
    // Ошибка миграции
  }

  // Таблица смен
  db.exec(`
    CREATE TABLE IF NOT EXISTS shifts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      start_time DATETIME NOT NULL,
      end_time DATETIME,
      status TEXT NOT NULL CHECK(status IN ('active', 'completed')),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // Таблица заявок - НОВАЯ СТРУКТУРА
  db.exec(`
    CREATE TABLE IF NOT EXISTS requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      master_id INTEGER NOT NULL,
      master_name TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      assigned_mechanic_id INTEGER NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('open', 'in_progress', 'completed', 'confirmed', 'cancelled')),
      photo_before TEXT,
      photo_after TEXT,
      completed_at DATETIME,
      confirmed_at DATETIME,
      work_report TEXT,
      spare_parts TEXT,
      problems_comments TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (master_id) REFERENCES users(id),
      FOREIGN KEY (assigned_mechanic_id) REFERENCES users(id)
    )
  `);

  // Таблица фотографий заявок (для будущего расширения)
  db.exec(`
    CREATE TABLE IF NOT EXISTS request_photos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      request_id INTEGER NOT NULL,
      photo_uri TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (request_id) REFERENCES requests(id) ON DELETE CASCADE
    )
  `);

  console.log('База данных инициализирована успешно');
};

module.exports = { db, initDatabase };
