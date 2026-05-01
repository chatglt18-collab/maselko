const User = require('../models/User');

const getAllUsers = async (req, res) => {
  try {
    const users = User.findAll();
    res.json(users);
  } catch (error) {
    console.error('Ошибка получения пользователей:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
};

const getUserById = async (req, res) => {
  try {
    const user = User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }
    res.json(user);
  } catch (error) {
    console.error('Ошибка получения пользователя:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
};

const createUser = async (req, res) => {
  try {
    const { phone, password, name, role, specialization, avatar } = req.body;

    if (!phone || !password || !name || !role) {
      return res.status(400).json({ error: 'Все обязательные поля должны быть заполнены' });
    }

    const existingUser = User.findByPhone(phone);
    if (existingUser) {
      return res.status(400).json({ error: 'Пользователь с таким телефоном уже существует' });
    }

    const user = await User.create({ phone, password, name, role, specialization, avatar });
    res.status(201).json(user);
  } catch (error) {
    console.error('Ошибка создания пользователя:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
};

const updateUser = async (req, res) => {
  try {
    const { phone, name, role, specialization, avatar } = req.body;
    const user = await User.update(req.params.id, { phone, name, role, specialization, avatar });

    if (!user) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }

    res.json(user);
  } catch (error) {
    console.error('Ошибка обновления пользователя:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
};

const deleteUser = async (req, res) => {
  try {
    User.delete(req.params.id);
    res.json({ message: 'Пользователь удален' });
  } catch (error) {
    console.error('Ошибка удаления пользователя:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
};

module.exports = {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser
};
