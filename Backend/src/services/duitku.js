const axios = require('axios');
const crypto = require('crypto');
const db = require('../config/database');

// Mock Duitku Configuration
const DUITKU_CONFIG = {
  merchantCode: process.env.DUITKU_MERCHANT_CODE || 'MOCK_MERCHANT',
  apiKey: process.env.DUITKU_API_KEY || 'mock_api_key_12345',
  callbackUrl: process.env.DUITKU_CALLBACK_URL || 'http://localhost:3000/api/payment/callback',
  returnUrl: process.env.FRONTEND_URL || 'http://localhost:3001',
  expiryPeriod: 60 // minutes
};

// Payment Methods (Mock)
const PAYMENT_METHODS = [
  { code: 'BCA', name: 'BCA Virtual Account', fee: 4000, type: 'VA' },
  { code: 'BNI', name: 'BNI Virtual Account', fee: 4000, type: 'VA' },
  { code: 'MANDIRI', name: 'Mandiri Virtual Account', fee: 4000, type: 'VA' },
  { code: 'BRI', name: 'BRI Virtual Account', fee: 4000, type: 'VA' },
  { code: 'QRIS', name: 'QRIS', fee: 0, type: 'QRIS' },
  { code: 'BNIVA', name: 'BNI VA', fee: 4000, type: 'VA' }
];

// Get available payment methods
const getPaymentMethods = () => {
  return {
    success: true,
    paymentFee: PAYMENT_METHODS
  };
};

// Create payment transaction (Mock)
const createTransaction = async (transactionData) => {
  try {
    const {
      merchantOrderId,
      paymentAmount,
      paymentMethod,
      customerEmail,
      productDetails,
      customerName
    } = transactionData;

    // Generate mock reference number
    const reference = `DUITKU-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
    
    // Calculate expiry time
    const expiryTime = new Date();
    expiryTime.setMinutes(expiryTime.getMinutes() + DUITKU_CONFIG.expiryPeriod);

    // Mock response
    const response = {
      success: true,
      merchantCode: DUITKU_CONFIG.merchantCode,
      reference: reference,
      paymentUrl: `${DUITKU_CONFIG.returnUrl}/payment/${reference}`, // Mock payment page
      vaNumber: paymentMethod.includes('VA') ? generateVANumber() : null,
      qrString: paymentMethod === 'QRIS' ? generateQRString() : null,
      amount: paymentAmount,
      statusCode: '00',
      statusMessage: 'SUCCESS'
    };

    return response;
  } catch (error) {
    console.error('Error creating Duitku transaction:', error);
    return {
      success: false,
      message: 'Failed to create payment transaction'
    };
  }
};

// Generate mock VA number
const generateVANumber = () => {
  return '8808' + Math.floor(1000000000 + Math.random() * 9000000000).toString();
};

// Generate mock QR String
const generateQRString = () => {
  return 'QRIS-' + crypto.randomBytes(32).toString('hex');
};

// Check transaction status (Mock)
const checkTransactionStatus = async (merchantOrderId) => {
  try {
    // In real implementation, this would call Duitku API
    // For mock, we check database
    const [rows] = await db.execute(
      'SELECT status, duitku_ref FROM transactions WHERE invoice_number = ?',
      [merchantOrderId]
    );

    if (rows.length === 0) {
      return {
        success: false,
        message: 'Transaction not found'
      };
    }

    return {
      success: true,
      merchantOrderId: merchantOrderId,
      reference: rows[0].duitku_ref,
      amount: rows[0].total_amount,
      statusCode: rows[0].status === 'PAID' ? '00' : '01',
      statusMessage: rows[0].status
    };
  } catch (error) {
    console.error('Error checking transaction status:', error);
    return {
      success: false,
      message: 'Failed to check transaction status'
    };
  }
};

// Simulate payment callback (for testing)
const simulatePaymentCallback = async (invoiceNumber, status = 'SUCCESS') => {
  try {
    const [transactions] = await db.execute(
      'SELECT * FROM transactions WHERE invoice_number = ?',
      [invoiceNumber]
    );

    if (transactions.length === 0) {
      return { success: false, message: 'Transaction not found' };
    }

    const transaction = transactions[0];

    // Simulate callback data
    const callbackData = {
      merchantCode: DUITKU_CONFIG.merchantCode,
      amount: transaction.total_amount,
      merchantOrderId: invoiceNumber,
      productDetail: 'Product Purchase',
      additionalParam: '',
      paymentCode: '12345678',
      resultCode: status === 'SUCCESS' ? '00' : '01',
      merchantUserId: transaction.buyer_id,
      reference: transaction.duitku_ref || `REF-${Date.now()}`,
      signature: 'mock_signature_' + crypto.randomBytes(16).toString('hex')
    };

    return {
      success: true,
      callbackData
    };
  } catch (error) {
    console.error('Error simulating callback:', error);
    return { success: false, message: 'Failed to simulate callback' };
  }
};

// Verify callback signature (Mock validation)
const verifySignature = (callbackData) => {
  // In real implementation, this would verify the signature from Duitku
  // For mock, we just return true
  return true;
};

module.exports = {
  PAYMENT_METHODS,
  getPaymentMethods,
  createTransaction,
  checkTransactionStatus,
  simulatePaymentCallback,
  verifySignature,
  DUITKU_CONFIG
};
