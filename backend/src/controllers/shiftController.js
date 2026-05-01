const Shift = require('../models/Shift');

const getAllShifts = async (req, res) => {
  try {
    const shifts = Shift.findAll();
    res.json(shifts);
  } catch (error) {
    console.error('Ошибка получения смен:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
};

const getShiftById = async (req, res) => {
  try {
    const shift = Shift.findById(req.params.id);
    if (!shift) {
      return res.status(404).json({ error: 'Смена не найдена' });
    }
    res.json(shift);
  } catch (error) {
    console.error('Ошибка получения смены:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
};

const getUserShifts = async (req, res) => {
  try {
    const userId = req.params.userId || req.user.id;
    const shifts = Shift.findByUserId(userId);
    res.json(shifts);
  } catch (error) {
    console.error('Ошибка получения смен пользователя:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
};

const getActiveShift = async (req, res) => {
  try {
    const userId = req.user.id;
    const shift = Shift.findActiveByUserId(userId);
    res.json(shift || null);
  } catch (error) {
    console.error('Ошибка получения активной смены:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
};

const startShift = async (req, res) => {
  try {
    const userId = req.user.id;

    // Проверяем, есть ли активная смена
    const activeShift = Shift.findActiveByUserId(userId);
    if (activeShift) {
      return res.status(400).json({ error: 'У вас уже есть активная смена' });
    }

    const startTime = new Date().toISOString();
    const shift = Shift.create({ userId, startTime });
    res.status(201).json(shift);
  } catch (error) {
    console.error('Ошибка начала смены:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
};

const endShift = async (req, res) => {
  try {
    const shiftId = req.params.id;
    const shift = Shift.findById(shiftId);

    if (!shift) {
      return res.status(404).json({ error: 'Смена не найдена' });
    }

    if (shift.user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Недостаточно прав' });
    }

    if (shift.status === 'completed') {
      return res.status(400).json({ error: 'Смена уже завершена' });
    }

    const endTime = new Date().toISOString();
    const updatedShift = Shift.endShift(shiftId, endTime);
    res.json(updatedShift);
  } catch (error) {
    console.error('Ошибка завершения смены:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
};

const deleteShift = async (req, res) => {
  try {
    Shift.delete(req.params.id);
    res.json({ message: 'Смена удалена' });
  } catch (error) {
    console.error('Ошибка удаления смены:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
};

module.exports = {
  getAllShifts,
  getShiftById,
  getUserShifts,
  getActiveShift,
  startShift,
  endShift,
  deleteShift
};
