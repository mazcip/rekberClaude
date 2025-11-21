const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { verifyToken, checkRole } = require('../middleware/auth');
const upload = require('../middleware/upload');

// Apply authentication middleware to all admin routes
router.use(verifyToken);
router.use(checkRole('admin'));

// Dashboard
router.get('/dashboard/stats', adminController.getDashboardStats);

// Merchant Verification
router.get('/merchants/pending', adminController.getPendingMerchants);
router.post('/verify-merchant', adminController.verifyMerchant);

// Product Moderation
router.get('/products/pending', adminController.getPendingProducts);
router.get('/products/:productId/images', adminController.getProductImages);
router.post('/approve-product', adminController.moderateProduct);

// WTB Moderation
router.get('/wtb', adminController.getAllWTB);
router.get('/wtb/pending', adminController.getPendingWTB);
router.put('/wtb/:requestId/status', adminController.moderateWTB);

// Withdrawals
router.get('/withdrawals', adminController.getPendingWithdrawals);
router.post('/approve-withdrawal', upload.single('proof_image'), adminController.approveWithdrawal);

// Arbitration/Disputes
router.get('/arbitration', adminController.getActiveDisputes);
router.get('/transactions/:transactionId/logs', adminController.getTransactionLogs);
router.post('/arbitration/resolve', adminController.resolveDispute);

// Settings
router.get('/settings', adminController.getSettings);
router.post('/settings', adminController.updateSettings);

// Merchant Statistics
router.get('/merchants/top', adminController.getTopMerchants);

module.exports = router;
