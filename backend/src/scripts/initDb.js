require('dotenv').config();
const { initDatabase } = require('../config/database');
const User = require('../models/User');

const initializeDatabase = async () => {
  try {
    console.log('Инициализация базы данных...');
    initDatabase();

    // Создаем тестовых пользователей
    console.log('Создание тестовых пользователей...');

    const users = [
      {
        phone: 'admin',
        password: 'admin123',
        name: 'Администратор',
        role: 'admin'
      },
      {
        phone: 'master1',
        password: 'master123',
        name: 'Мастер Иван',
        role: 'master'
      },
      {
        phone: 'mechanic1',
        password: 'mechanic123',
        name: 'Механик Петр',
        role: 'mechanic'
      }
    ];

    for (const userData of users) {
      try {
        const existingUser = User.findByPhone(userData.phone);
        if (!existingUser) {
          await User.create(userData);
          console.log(`Создан пользователь: ${userData.name} (${userData.role})`);
        } else {
          console.log(`Пользователь ${userData.name} уже существует`);
        }
      } catch (error) {
        console.error(`Ошибка создания пользователя ${userData.name}:`, error.message);
      }
    }

    console.log('\nБаза данных успешно инициализирована!');
    console.log('\nТестовые учетные данные:');
    console.log('Администратор - Логин: admin, Пароль: admin123');
    console.log('Мастер - Логин: master1, Пароль: master123');
    console.log('Механик - Логин: mechanic1, Пароль: mechanic123');

    process.exit(0);
  } catch (error) {
    console.error('Ошибка инициализации базы данных:', error);
    process.exit(1);
  }
};

initializeDatabase();
