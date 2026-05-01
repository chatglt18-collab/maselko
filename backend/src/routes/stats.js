const express = require('express');
const router = express.Router();
const {
  getWorkersStats,
  getSummaryStats,
  exportReport
} = require('../controllers/statsController');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

// Все маршруты требуют аутентификации и роли admin
router.use(authenticateToken);
router.use(authorizeRoles('admin'));

router.get('/workers', getWorkersStats);
router.get('/summary', getSummaryStats);
router.get('/export', exportReport);

module.exports = router;
