const express = require('express');
const router = express.Router();
const {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser
} = require('../controllers/userController');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

// Все маршруты требуют аутентификации
router.use(authenticateToken);

router.get('/', authorizeRoles('admin'), getAllUsers);
router.get('/:id', getUserById);
router.post('/', authorizeRoles('admin'), createUser);
router.put('/:id', authorizeRoles('admin'), updateUser);
router.delete('/:id', authorizeRoles('admin'), deleteUser);

module.exports = router;
