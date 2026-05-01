const express = require('express');
const router = express.Router();
const { login, register, getMe, updateFCMToken } = require('../controllers/authController');
const { authenticateToken } = require('../middleware/auth');

router.post('/login', login);
router.post('/register', register);
router.get('/me', authenticateToken, getMe);
router.post('/fcm-token', authenticateToken, updateFCMToken);

module.exports = router;
