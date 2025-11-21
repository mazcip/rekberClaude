const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../config/database');

// Generate JWT Token
const generateToken = (user) => {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      username: user.username,
      role: user.role
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

// Admin Login
const adminLogin = async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: 'Username and password are required'
      });
    }

    // Find admin user
    const [users] = await db.execute(
      'SELECT * FROM users WHERE (username = ? OR email = ?) AND role = ? AND is_active = TRUE',
      [username, username, 'admin']
    );

    if (users.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials or account not active'
      });
    }

    const user = users[0];

    // Verify password
    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Generate token
    const token = generateToken(user);

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        token,
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          role: user.role
        }
      }
    });
  } catch (error) {
    console.error('Admin login error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// Merchant Registration
const merchantRegister = async (req, res) => {
  try {
    const {
      email,
      username,
      password,
      shop_name,
      full_name,
      address,
      phone_number,
      bank_name,
      bank_acc_no,
      bank_acc_name
    } = req.body;

    // Validate required fields
    if (!username || !password || !shop_name || !full_name || !address || !phone_number) {
      return res.status(400).json({
        success: false,
        message: 'All required fields must be filled'
      });
    }

    // Check file uploads (KTP and Ijazah)
    if (!req.files || !req.files.ktp_image || !req.files.ijazah_image) {
      return res.status(400).json({
        success: false,
        message: 'KTP and Ijazah images are required'
      });
    }

    // Check if username or email already exists
    const [existing] = await db.execute(
      'SELECT id FROM users WHERE username = ? OR email = ?',
      [username, email || null]
    );

    if (existing.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Username or email already exists'
      });
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);

    // Start transaction
    const connection = await db.getConnection();
    await connection.beginTransaction();

    try {
      // Insert user
      const [userResult] = await connection.execute(
        'INSERT INTO users (email, username, password_hash, role, is_active) VALUES (?, ?, ?, ?, ?)',
        [email || null, username, passwordHash, 'merchant', false]
      );

      const userId = userResult.insertId;

      // Get file URLs
      const ktpImageUrl = '/uploads/ktp/' + req.files.ktp_image[0].filename;
      const ijazahImageUrl = '/uploads/ijazah/' + req.files.ijazah_image[0].filename;

      // Insert merchant profile
      await connection.execute(
        `INSERT INTO merchants (user_id, username, shop_name, full_name, address, phone_number, 
         ktp_image_url, ijazah_image_url, bank_name, bank_acc_no, bank_acc_name) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [userId, username, shop_name, full_name, address, phone_number, 
         ktpImageUrl, ijazahImageUrl, bank_name || null, bank_acc_no || null, bank_acc_name || null]
      );

      await connection.commit();

      res.status(201).json({
        success: true,
        message: 'Registration successful. Please wait for admin verification.',
        data: {
          userId,
          username
        }
      });
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('Merchant registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Registration failed'
    });
  }
};

// Merchant Login
const merchantLogin = async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: 'Username and password are required'
      });
    }

    // Find merchant user
    const [users] = await db.execute(
      'SELECT u.*, m.id as merchant_id, m.shop_name, m.balance FROM users u ' +
      'LEFT JOIN merchants m ON u.id = m.user_id ' +
      'WHERE u.username = ? AND u.role = ?',
      [username, 'merchant']
    );

    if (users.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    const user = users[0];

    // Check if account is active
    if (!user.is_active) {
      return res.status(403).json({
        success: false,
        message: 'Account is not yet verified by admin'
      });
    }

    // Verify password
    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Generate token
    const token = generateToken(user);

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        token,
        user: {
          id: user.id,
          merchant_id: user.merchant_id,
          username: user.username,
          email: user.email,
          role: user.role,
          shop_name: user.shop_name,
          balance: user.balance
        }
      }
    });
  } catch (error) {
    console.error('Merchant login error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// Buyer Registration
const buyerRegister = async (req, res) => {
  try {
    const { email, username, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required'
      });
    }

    // Check if email already exists
    const [existing] = await db.execute(
      'SELECT id FROM users WHERE email = ?',
      [email]
    );

    if (existing.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Email already exists'
      });
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);

    // Insert buyer
    const [result] = await db.execute(
      'INSERT INTO users (email, username, password_hash, role, is_active) VALUES (?, ?, ?, ?, ?)',
      [email, username || null, passwordHash, 'buyer', true] // Buyers are active by default
    );

    res.status(201).json({
      success: true,
      message: 'Registration successful',
      data: {
        userId: result.insertId,
        email
      }
    });
  } catch (error) {
    console.error('Buyer registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Registration failed'
    });
  }
};

// Buyer Login
const buyerLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required'
      });
    }

    // Find buyer user
    const [users] = await db.execute(
      'SELECT * FROM users WHERE email = ? AND role = ? AND is_active = TRUE',
      [email, 'buyer']
    );

    if (users.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    const user = users[0];

    // Verify password
    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Generate token
    const token = generateToken(user);

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        token,
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          role: user.role,
          buyer_tier: user.buyer_tier,
          user_credit: user.user_credit
        }
      }
    });
  } catch (error) {
    console.error('Buyer login error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// Create Withdrawal Request
const createWithdrawal = async (req, res) => {
  try {
    const { amount } = req.body;
    const merchantId = req.user.id; // Assuming this comes from auth middleware

    if (!amount || amount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Amount is required and must be greater than 0'
      });
    }

    const connection = await db.getConnection();
    await connection.beginTransaction();

    try {
      // Get merchant details to check balance and bank information
      const [merchants] = await connection.execute(
        'SELECT m.*, u.username FROM merchants m JOIN users u ON m.user_id = u.id WHERE m.id = ?',
        [merchantId]
      );

      if (merchants.length === 0) {
        await connection.rollback();
        return res.status(404).json({
          success: false,
          message: 'Merchant not found'
        });
      }

      const merchant = merchants[0];

      // Check if merchant has sufficient balance
      if (parseFloat(merchant.balance) < parseFloat(amount)) {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message: 'Insufficient balance for withdrawal'
        });
      }

      // Get admin settings for bank list and fees
      const [settings] = await connection.execute('SELECT * FROM settings');
      const settingsObj = settings.reduce((obj, item) => {
        obj[item.setting_key] = item.setting_value;
        return obj;
      }, {});

      // Parse admin bank list
      const adminBankList = JSON.parse(settingsObj.admin_bank_list || '[]');
      const interbankFee = parseFloat(settingsObj.interbank_fee || 0);
      const adminFee = parseFloat(settingsObj.admin_fee_default || 0);

      // Determine fee based on if merchant's bank is in admin bank list
      let feeDeducted = 0;
      if (adminBankList.includes(merchant.bank_name)) {
        // Same bank (in admin list) - apply interbank fee
        feeDeducted = interbankFee;
      } else {
        // Different bank (not in admin list) - apply default admin fee
        feeDeducted = adminFee;
      }

      // Create withdrawal request
      const [result] = await connection.execute(
        'INSERT INTO withdrawals (merchant_id, amount, fee_deducted, status) VALUES (?, ?, ?, ?)',
        [merchantId, amount, feeDeducted, 'PENDING']
      );

      await connection.commit();

      res.json({
        success: true,
        message: 'Withdrawal request created successfully',
        data: {
          id: result.insertId,
          amount: parseFloat(amount),
          fee_deducted: feeDeducted,
          total_deducted: parseFloat(amount) + feeDeducted,
          status: 'PENDING'
        }
      });
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('Create withdrawal error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create withdrawal request'
    });
  }
};

module.exports = {
  adminLogin,
  merchantRegister,
  merchantLogin,
  buyerRegister,
  buyerLogin,
  createWithdrawal
};
