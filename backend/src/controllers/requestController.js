const Request = require('../models/Request');
const User = require('../models/User');
const notificationService = require('../services/notificationService');

const getAllRequests = async (req, res) => {
  try {
    const requests = Request.findAll();
    res.json(requests);
  } catch (error) {
    console.error('Ошибка получения заявок:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
};

const getRequestById = async (req, res) => {
  try {
    const request = Request.findById(req.params.id);
    if (!request) {
      return res.status(404).json({ error: 'Заявка не найдена' });
    }
    res.json(request);
  } catch (error) {
    console.error('Ошибка получения заявки:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
};

const getUserRequests = async (req, res) => {
  try {
    const userId = req.params.userId;
    const requests = Request.findByUserId(userId);
    res.json(requests);
  } catch (error) {
    console.error('Ошибка получения заявок пользователя:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
};

const getShiftRequests = async (req, res) => {
  try {
    const requests = Request.findAll();
    res.json(requests);
  } catch (error) {
    console.error('Ошибка получения заявок:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
};

const createRequest = async (req, res) => {
  try {
    console.log('[createRequest] RAW req.body:', JSON.stringify(req.body));
    console.log('[createRequest] req.body type:', typeof req.body);
    console.log('[createRequest] req.body keys:', Object.keys(req.body || {}));

    const {
      masterId,
      masterName,
      title,
      description,
      assignedMechanicId,
      status
    } = req.body;

    console.log('[createRequest] Received data:', {
      masterId,
      masterName,
      title,
      description,
      assignedMechanicId,
      status
    });

    if (!masterId || !masterName || !title || !assignedMechanicId) {
      console.log('[createRequest] Validation failed:', {
        hasMasterId: !!masterId,
        hasMasterName: !!masterName,
        hasTitle: !!title,
        hasAssignedMechanicId: !!assignedMechanicId
      });
      return res.status(400).json({
        error: 'Заполните все обязательные поля',
        debug: {
          masterId: masterId,
          masterName: masterName,
          title: title,
          assignedMechanicId: assignedMechanicId,
          receivedBody: req.body
        }
      });
    }

    console.log('[createRequest] Creating request in database...');
    const request = Request.create({
      masterId,
      masterName,
      title,
      description,
      assignedMechanicId,
      status: status || 'open'
    });
    console.log('[createRequest] Request created:', request);

    // Отправляем уведомление механику о новой задаче
    console.log('[createRequest] Sending notification...');
    await notificationService.notifyNewTask(assignedMechanicId, request);
    console.log('[createRequest] Notification sent');

    res.status(201).json(request);
  } catch (error) {
    console.error('[createRequest] ERROR:', error);
    console.error('[createRequest] Stack:', error.stack);
    res.status(500).json({
      error: 'Ошибка сервера',
      debug: {
        message: error.message,
        stack: error.stack
      }
    });
  }
};

const updateRequest = async (req, res) => {
  try {
    const requestId = req.params.id;
    const oldRequest = Request.findById(requestId);

    if (!oldRequest) {
      return res.status(404).json({ error: 'Заявка не найдена' });
    }

    const updatedRequest = Request.update(requestId, req.body);

    // Проверяем изменение статуса и отправляем уведомления
    if (oldRequest.status !== updatedRequest.status) {
      // Механик завершил работу - уведомляем мастера
      if (updatedRequest.status === 'completed') {
        const mechanicId = updatedRequest.assigned_mechanic_id || updatedRequest.assignedMechanicId;
        const mechanic = User.findById(mechanicId);
        const mechanicName = mechanic ? mechanic.name : 'Механик';
        const masterId = updatedRequest.master_id || updatedRequest.masterId;

        if (masterId) {
          await notificationService.notifyTaskCompleted(masterId, updatedRequest, mechanicName);
        }
      }

      // Мастер принял работу - уведомляем механика
      if (updatedRequest.status === 'confirmed') {
        const mechanicId = updatedRequest.assigned_mechanic_id || updatedRequest.assignedMechanicId;
        if (mechanicId) {
          await notificationService.notifyTaskConfirmed(mechanicId, updatedRequest);
        }
      }
    }

    res.json(updatedRequest);
  } catch (error) {
    console.error('Ошибка обновления заявки:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
};

const deleteRequest = async (req, res) => {
  try {
    const requestId = req.params.id;
    const request = Request.findById(requestId);

    if (!request) {
      return res.status(404).json({ error: 'Заявка не найдена' });
    }

    Request.delete(requestId);
    res.json({ message: 'Заявка удалена' });
  } catch (error) {
    console.error('Ошибка удаления заявки:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
};

const addPhoto = async (req, res) => {
  try {
    const { requestId, photoUri } = req.body;

    if (!requestId || !photoUri) {
      return res.status(400).json({ error: 'requestId и photoUri обязательны' });
    }

    const request = Request.findById(requestId);
    if (!request) {
      return res.status(404).json({ error: 'Заявка не найдена' });
    }

    res.status(201).json({ message: 'Фото добавлено' });
  } catch (error) {
    console.error('Ошибка добавления фото:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
};

const deletePhoto = async (req, res) => {
  try {
    res.json({ message: 'Фото удалено' });
  } catch (error) {
    console.error('Ошибка удаления фото:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
};

module.exports = {
  getAllRequests,
  getRequestById,
  getUserRequests,
  getShiftRequests,
  createRequest,
  updateRequest,
  deleteRequest,
  addPhoto,
  deletePhoto
};
