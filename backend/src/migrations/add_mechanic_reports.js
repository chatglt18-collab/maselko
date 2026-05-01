const { db } = require('../config/database');

/**
 * Миграция для добавления поддержки отчетов механика
 */
function migrate() {
  console.log('Начало миграции: добавление поддержки отчетов механика...');

  try {
    // Добавляем новые колонки для отчетов механика
    db.exec(`
      ALTER TABLE requests ADD COLUMN work_report TEXT;
    `);
    console.log('✓ Добавлена колонка work_report');
  } catch (e) {
    if (e.message.includes('duplicate column name')) {
      console.log('✓ Колонка work_report уже существует');
    } else {
      throw e;
    }
  }

  try {
    db.exec(`
      ALTER TABLE requests ADD COLUMN spare_parts TEXT;
    `);
    console.log('✓ Добавлена колонка spare_parts');
  } catch (e) {
    if (e.message.includes('duplicate column name')) {
      console.log('✓ Колонка spare_parts уже существует');
    } else {
      throw e;
    }
  }

  try {
    db.exec(`
      ALTER TABLE requests ADD COLUMN problems_comments TEXT;
    `);
    console.log('✓ Добавлена колонка problems_comments');
  } catch (e) {
    if (e.message.includes('duplicate column name')) {
      console.log('✓ Колонка problems_comments уже существует');
    } else {
      throw e;
    }
  }

  try {
    db.exec(`
      ALTER TABLE requests ADD COLUMN photo_before TEXT;
    `);
    console.log('✓ Добавлена колонка photo_before');
  } catch (e) {
    if (e.message.includes('duplicate column name')) {
      console.log('✓ Колонка photo_before уже существует');
    } else {
      throw e;
    }
  }

  try {
    db.exec(`
      ALTER TABLE requests ADD COLUMN photo_after TEXT;
    `);
    console.log('✓ Добавлена колонка photo_after');
  } catch (e) {
    if (e.message.includes('duplicate column name')) {
      console.log('✓ Колонка photo_after уже существует');
    } else {
      throw e;
    }
  }

  try {
    db.exec(`
      ALTER TABLE requests ADD COLUMN completed_at DATETIME;
    `);
    console.log('✓ Добавлена колонка completed_at');
  } catch (e) {
    if (e.message.includes('duplicate column name')) {
      console.log('✓ Колонка completed_at уже существует');
    } else {
      throw e;
    }
  }

  try {
    db.exec(`
      ALTER TABLE requests ADD COLUMN confirmed_at DATETIME;
    `);
    console.log('✓ Добавлена колонка confirmed_at');
  } catch (e) {
    if (e.message.includes('duplicate column name')) {
      console.log('✓ Колонка confirmed_at уже существует');
    } else {
      throw e;
    }
  }

  try {
    db.exec(`
      ALTER TABLE requests ADD COLUMN master_id INTEGER;
    `);
    console.log('✓ Добавлена колонка master_id');
  } catch (e) {
    if (e.message.includes('duplicate column name')) {
      console.log('✓ Колонка master_id уже существует');
    } else {
      throw e;
    }
  }

  try {
    db.exec(`
      ALTER TABLE requests ADD COLUMN master_name TEXT;
    `);
    console.log('✓ Добавлена колонка master_name');
  } catch (e) {
    if (e.message.includes('duplicate column name')) {
      console.log('✓ Колонка master_name уже существует');
    } else {
      throw e;
    }
  }

  try {
    db.exec(`
      ALTER TABLE requests ADD COLUMN assigned_mechanic_id INTEGER;
    `);
    console.log('✓ Добавлена колонка assigned_mechanic_id');
  } catch (e) {
    if (e.message.includes('duplicate column name')) {
      console.log('✓ Колонка assigned_mechanic_id уже существует');
    } else {
      throw e;
    }
  }

  try {
    db.exec(`
      ALTER TABLE requests ADD COLUMN title TEXT;
    `);
    console.log('✓ Добавлена колонка title');
  } catch (e) {
    if (e.message.includes('duplicate column name')) {
      console.log('✓ Колонка title уже существует');
    } else {
      throw e;
    }
  }

  console.log('✅ Миграция завершена успешно!');
}

// Запускаем миграцию, если файл вызван напрямую
if (require.main === module) {
  migrate();
  process.exit(0);
}

module.exports = { migrate };
