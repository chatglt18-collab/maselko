const express = require('express');
const router = express.Router();
const {
  getAllRequests,
  getRequestById,
  getUserRequests,
  getShiftRequests,
  createRequest,
  updateRequest,
  deleteRequest,
  addPhoto,
  deletePhoto
} = require('../controllers/requestController');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

// Все маршруты требуют аутентификации
router.use(authenticateToken);

router.get('/', getAllRequests);
router.get('/user/:userId', getUserRequests);
router.get('/shift/:shiftId', getShiftRequests);
router.get('/:id', getRequestById);
router.post('/', createRequest);
router.put('/:id', updateRequest);
router.delete('/:id', deleteRequest);

// Маршруты для работы с фотографиями
router.post('/photos', addPhoto);
router.delete('/photos/:photoId', deletePhoto);

module.exports = router;
