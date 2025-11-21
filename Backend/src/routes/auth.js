const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const upload = require('../middleware/upload');

// Admin Auth
router.post('/admin/login', authController.adminLogin);

// Merchant Auth
router.post('/merchant/register', upload.fields([
  { name: 'ktp_image', maxCount: 1 },
  { name: 'ijazah_image', maxCount: 1 }
]), authController.merchantRegister);
router.post('/merchant/login', authController.merchantLogin);

// Buyer Auth
router.post('/buyer/register', authController.buyerRegister);
router.post('/buyer/login', authController.buyerLogin);

module.exports = router;
