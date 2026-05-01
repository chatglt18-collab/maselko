const jwt = require('jsonwebtoken');
const User = require('../models/User');

const login = async (req, res) => {
  try {
    const { phone, password } = req.body;

    if (!phone || !password) {
      return res.status(400).json({ error: 'Необходимо указать телефон и пароль' });
    }

    const user = User.findByPhone(phone);

    if (!user) {
      return res.status(401).json({ error: 'Неверный телефон или пароль' });
    }

    const isPasswordValid = await User.verifyPassword(user, password);

    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Неверный телефон или пароль' });
    }

    const token = jwt.sign(
      { id: user.id, phone: user.phone, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    const { password: _, ...userWithoutPassword } = user;

    res.json({
      token,
      user: userWithoutPassword
    });
  } catch (error) {
    console.error('Ошибка при входе:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
};

const register = async (req, res) => {
  try {
    const { phone, password, name, role } = req.body;

    if (!phone || !password || !name || !role) {
      return res.status(400).json({ error: 'Все поля обязательны' });
    }

    const existingUser = User.findByPhone(phone);
    if (existingUser) {
      return res.status(400).json({ error: 'Пользователь с таким телефоном уже существует' });
    }

    const user = await User.create({ phone, password, name, role });

    const token = jwt.sign(
      { id: user.id, phone: user.phone, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({
      token,
      user
    });
  } catch (error) {
    console.error('Ошибка при регистрации:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
};

const getMe = async (req, res) => {
  try {
    const user = User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }
    res.json(user);
  } catch (error) {
    console.error('Ошибка получения пользователя:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
};

const updateFCMToken = async (req, res) => {
  try {
    const { fcmToken } = req.body;

    if (!fcmToken) {
      return res.status(400).json({ error: 'FCM токен обязателен' });
    }

    const user = User.updateFCMToken(req.user.id, fcmToken);
    res.json({ message: 'FCM токен обновлен', user });
  } catch (error) {
    console.error('Ошибка обновления FCM токена:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
};

module.exports = { login, register, getMe, updateFCMToken };
