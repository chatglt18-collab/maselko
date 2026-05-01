const express = require('express');
const router = express.Router();
const {
  getAllShifts,
  getShiftById,
  getUserShifts,
  getActiveShift,
  startShift,
  endShift,
  deleteShift
} = require('../controllers/shiftController');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

// Все маршруты требуют аутентификации
router.use(authenticateToken);

router.get('/', authorizeRoles('admin'), getAllShifts);
router.get('/active', getActiveShift);
router.get('/user/:userId', getUserShifts);
router.get('/:id', getShiftById);
router.post('/start', startShift);
router.put('/:id/end', endShift);
router.delete('/:id', authorizeRoles('admin'), deleteShift);

module.exports = router;
