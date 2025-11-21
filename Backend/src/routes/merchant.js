const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { verifyToken, checkRole } = require('../middleware/auth');

// Apply authentication middleware to all merchant routes
router.use(verifyToken);
router.use(checkRole('merchant')); // Only merchants can access these routes

// Create withdrawal request
router.post('/withdraw', authController.createWithdrawal);

module.exports = router;