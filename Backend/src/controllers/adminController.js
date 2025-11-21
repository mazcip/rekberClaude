const db = require('../config/database');
const { sendNotification } = require('../services/telegram');

// Get Dashboard Statistics
const getDashboardStats = async (req, res) => {
  try {
    // Get total users by role
    const [userStats] = await db.execute(
      'SELECT role, COUNT(*) as count FROM users GROUP BY role'
    );

    // Get total products by status
    const [productStats] = await db.execute(
      'SELECT status, COUNT(*) as count FROM products GROUP BY status'
    );

    // Get total transactions by status
    const [transactionStats] = await db.execute(
      'SELECT status, COUNT(*) as count FROM transactions GROUP BY status'
    );

    // Get pending items count
    const [pendingCounts] = await db.execute(`
      SELECT 
        (SELECT COUNT(*) FROM merchants m JOIN users u ON m.user_id = u.id WHERE u.is_active = FALSE) as pending_merchants,
        (SELECT COUNT(*) FROM products WHERE status = 'pending') as pending_products,
        (SELECT COUNT(*) FROM wtb_requests WHERE status = 'pending') as pending_wtb,
        (SELECT COUNT(*) FROM withdrawals WHERE status = 'PENDING') as pending_withdrawals,
        (SELECT COUNT(*) FROM transactions WHERE status = 'DISPUTE') as active_disputes
    `);

    // Get revenue stats
    const [revenueStats] = await db.execute(`
      SELECT 
        SUM(app_fee) as total_app_fee,
        SUM(gateway_fee) as total_gateway_fee,
        SUM(total_amount) as total_transaction_amount
      FROM transactions
      WHERE status = 'COMPLETED'
    `);

    res.json({
      success: true,
      data: {
        users: userStats,
        products: productStats,
        transactions: transactionStats,
        pending: pendingCounts[0],
        revenue: revenueStats[0]
      }
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch dashboard statistics'
    });
  }
};

// Get Pending Merchants
const getPendingMerchants = async (req, res) => {
  try {
    const [merchants] = await db.execute(`
      SELECT 
        m.id, m.user_id, m.username, m.shop_name, m.full_name, 
        m.address, m.phone_number, m.ktp_image_url, m.ijazah_image_url,
        m.bank_name, m.bank_acc_no, m.bank_acc_name, m.created_at,
        u.email, u.is_active
      FROM merchants m
      JOIN users u ON m.user_id = u.id
      WHERE u.is_active = FALSE AND u.role = 'merchant'
      ORDER BY m.created_at DESC
    `);

    res.json({
      success: true,
      data: merchants
    });
  } catch (error) {
    console.error('Get pending merchants error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch pending merchants'
    });
  }
};

// Verify Merchant (Approve/Reject)
const verifyMerchant = async (req, res) => {
  try {
    const { user_id, action, admin_note } = req.body; // action: 'approve' or 'reject'

    if (!user_id || !action) {
      return res.status(400).json({
        success: false,
        message: 'User ID and action are required'
      });
    }

    if (action === 'approve') {
      // Activate merchant account
      await db.execute(
        'UPDATE users SET is_active = TRUE WHERE id = ? AND role = ?',
        [user_id, 'merchant']
      );

      // Get merchant details for notification
      const [merchants] = await db.execute(
        'SELECT u.telegram_chat_id, m.shop_name FROM users u JOIN merchants m ON u.id = m.user_id WHERE u.id = ?',
        [user_id]
      );

      // Send notification via Telegram if chat_id exists
      if (merchants[0]?.telegram_chat_id) {
        await sendNotification(
          merchants[0].telegram_chat_id,
          `✅ *Akun Disetujui!*\n\nSelamat! Akun merchant Anda "${merchants[0].shop_name}" telah diverifikasi dan diaktifkan.\n\nAnda sekarang dapat login dan mulai berjualan.`
        );
      }

      res.json({
        success: true,
        message: 'Merchant approved successfully'
      });
    } else if (action === 'reject') {
      // Delete merchant and user
      await db.execute('DELETE FROM users WHERE id = ?', [user_id]);

      res.json({
        success: true,
        message: 'Merchant rejected and removed'
      });
    } else {
      res.status(400).json({
        success: false,
        message: 'Invalid action'
      });
    }
  } catch (error) {
    console.error('Verify merchant error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to verify merchant'
    });
  }
};

// Get Pending Products
const getPendingProducts = async (req, res) => {
  try {
    const [products] = await db.execute(`
      SELECT 
        p.id, p.name, p.description, p.price, p.stock, p.is_digital,
        p.status, p.thumbnail_url, p.created_at,
        m.shop_name, m.username as merchant_username,
        c.name as category_name,
        (SELECT COUNT(*) FROM product_images WHERE product_id = p.id) as image_count
      FROM products p
      JOIN merchants m ON p.merchant_id = m.id
      JOIN categories c ON p.category_id = c.id
      WHERE p.status = 'pending'
      ORDER BY p.created_at DESC
    `);

    res.json({
      success: true,
      data: products
    });
  } catch (error) {
    console.error('Get pending products error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch pending products'
    });
  }
};

// Get Product Images
const getProductImages = async (req, res) => {
  try {
    const { productId } = req.params;

    const [images] = await db.execute(
      'SELECT * FROM product_images WHERE product_id = ? ORDER BY sort_order ASC',
      [productId]
    );

    res.json({
      success: true,
      data: images
    });
  } catch (error) {
    console.error('Get product images error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch product images'
    });
  }
};

// Approve/Reject Product
const moderateProduct = async (req, res) => {
  try {
    const { productId, action, admin_note } = req.body; // action: 'approve', 'reject', 'ban'

    if (!productId || !action) {
      return res.status(400).json({
        success: false,
        message: 'Product ID and action are required'
      });
    }

    let newStatus;
    switch (action) {
      case 'approve':
        newStatus = 'active';
        break;
      case 'reject':
        newStatus = 'rejected';
        break;
      case 'ban':
        newStatus = 'banned';
        break;
      default:
        return res.status(400).json({
          success: false,
          message: 'Invalid action'
        });
    }

    await db.execute(
      'UPDATE products SET status = ?, admin_note = ? WHERE id = ?',
      [newStatus, admin_note || null, productId]
    );

    res.json({
      success: true,
      message: `Product ${action}ed successfully`
    });
  } catch (error) {
    console.error('Moderate product error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to moderate product'
    });
  }
};

// Get All WTB Requests with optional status filter
const getAllWTB = async (req, res) => {
  try {
    const { status } = req.query;
    
    let query = `
      SELECT 
        w.id, w.title, w.description, w.budget_min, w.budget_max,
        w.status, w.created_at, w.updated_at,
        u.email, u.username as buyer_username,
        c.name as category_name
      FROM wtb_requests w
      JOIN users u ON w.buyer_id = u.id
      JOIN categories c ON w.category_id = c.id
    `;
    
    const params = [];
    if (status) {
      query += ' WHERE w.status = ?';
      params.push(status);
    }
    
    query += ' ORDER BY w.created_at DESC';
    
    const [requests] = await db.execute(query, params);

    res.json({
      success: true,
      data: requests
    });
  } catch (error) {
    console.error('Get WTB requests error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch WTB requests'
    });
  }
};

// Get Pending WTB Requests (legacy endpoint)
const getPendingWTB = async (req, res) => {
  try {
    const [requests] = await db.execute(`
      SELECT 
        w.id, w.title, w.description, w.budget_min, w.budget_max,
        w.status, w.created_at,
        u.email, u.username as buyer_username,
        c.name as category_name
      FROM wtb_requests w
      JOIN users u ON w.buyer_id = u.id
      JOIN categories c ON w.category_id = c.id
      WHERE w.status = 'pending'
      ORDER BY w.created_at DESC
    `);

    res.json({
      success: true,
      data: requests
    });
  } catch (error) {
    console.error('Get pending WTB error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch pending WTB requests'
    });
  }
};

// Moderate WTB Request
const moderateWTB = async (req, res) => {
  try {
    const { requestId } = req.params;
    const { status } = req.body; // status: 'active', 'rejected', 'closed'

    if (!status) {
      return res.status(400).json({
        success: false,
        message: 'Status is required'
      });
    }

    await db.execute(
      'UPDATE wtb_requests SET status = ? WHERE id = ?',
      [status, requestId]
    );

    res.json({
      success: true,
      message: 'WTB request updated successfully'
    });
  } catch (error) {
    console.error('Moderate WTB error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to moderate WTB request'
    });
  }
};

// Get Pending Withdrawals
const getPendingWithdrawals = async (req, res) => {
  try {
    const [withdrawals] = await db.execute(`
      SELECT
        w.id, w.amount, w.fee_deducted, w.status, w.created_at,
        m.shop_name, m.bank_name, m.bank_acc_no, m.bank_acc_name,
        m.balance as current_balance
      FROM withdrawals w
      JOIN merchants m ON w.merchant_id = m.id
      WHERE w.status = 'PENDING'
      ORDER BY w.created_at ASC
    `);

    // Get admin settings to determine if banks are in admin list
    const [settings] = await db.execute('SELECT * FROM settings');
    const settingsObj = settings.reduce((obj, item) => {
      obj[item.setting_key] = item.setting_value;
      return obj;
    }, {});

    const adminBankList = JSON.parse(settingsObj.admin_bank_list || '[]');

    // Add bank type info to each withdrawal
    const withdrawalsWithBankType = withdrawals.map(withdrawal => ({
      ...withdrawal,
      is_admin_bank: adminBankList.includes(withdrawal.bank_name),
      admin_fee: parseFloat(settingsObj.admin_fee_default || 5000),
      interbank_fee: parseFloat(settingsObj.interbank_fee || 2500)
    }));

    res.json({
      success: true,
      data: withdrawalsWithBankType
    });
  } catch (error) {
    console.error('Get pending withdrawals error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch pending withdrawals'
    });
  }
};

// Approve Withdrawal
const approveWithdrawal = async (req, res) => {
  try {
    const { withdrawalId, action } = req.body; // action: 'approve' or 'reject'
    const proofImage = req.file ? '/uploads/proofs/' + req.file.filename : null;

    if (!withdrawalId || !action) {
      return res.status(400).json({
        success: false,
        message: 'Withdrawal ID and action are required'
      });
    }

    if (action === 'approve') {
      if (!proofImage) {
        return res.status(400).json({
          success: false,
          message: 'Proof image is required for approval'
        });
      }

      const connection = await db.getConnection();
      await connection.beginTransaction();

      try {
        // Get withdrawal details
        const [withdrawals] = await connection.execute(
          'SELECT w.*, m.bank_name FROM withdrawals w JOIN merchants m ON w.merchant_id = m.id WHERE w.id = ?',
          [withdrawalId]
        );

        if (withdrawals.length === 0) {
          await connection.rollback();
          return res.status(404).json({
            success: false,
            message: 'Withdrawal not found'
          });
        }

        const withdrawal = withdrawals[0];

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
        if (adminBankList.includes(withdrawal.bank_name)) {
          // Same bank (in admin list) - apply interbank fee
          feeDeducted = interbankFee;
        } else {
          // Different bank (not in admin list) - apply default admin fee
          feeDeducted = adminFee;
        }

        // Update withdrawal record with the calculated fee
        await connection.execute(
          'UPDATE withdrawals SET fee_deducted = ? WHERE id = ?',
          [feeDeducted, withdrawalId]
        );

        const totalAmount = parseFloat(withdrawal.amount) + feeDeducted;

        // Deduct from merchant balance
        await connection.execute(
          'UPDATE merchants SET balance = balance - ? WHERE id = ?',
          [totalAmount, withdrawal.merchant_id]
        );

        // Update withdrawal status
        await connection.execute(
          'UPDATE withdrawals SET status = ?, proof_image = ? WHERE id = ?',
          ['APPROVED', proofImage, withdrawalId]
        );

        await connection.commit();

        res.json({
          success: true,
          message: 'Withdrawal approved successfully'
        });
      } catch (error) {
        await connection.rollback();
        throw error;
      } finally {
        connection.release();
      }
    } else if (action === 'reject') {
      await db.execute(
        'UPDATE withdrawals SET status = ? WHERE id = ?',
        ['REJECTED', withdrawalId]
      );

      res.json({
        success: true,
        message: 'Withdrawal rejected'
      });
    } else {
      res.status(400).json({
        success: false,
        message: 'Invalid action'
      });
    }
  } catch (error) {
    console.error('Approve withdrawal error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to process withdrawal'
    });
  }
};

// Get Active Disputes
const getActiveDisputes = async (req, res) => {
  try {
    const [disputes] = await db.execute(`
      SELECT
        t.id, t.invoice_number, t.status, t.total_amount, t.created_at,
        t.product_id,
        buyer.email as buyer_email, buyer.username as buyer_username,
        merchant.shop_name,
        p.name as product_name
      FROM transactions t
      JOIN users buyer ON t.buyer_id = buyer.id
      JOIN merchants merchant ON t.merchant_id = merchant.id
      JOIN products p ON t.product_id = p.id
      WHERE t.status = 'DISPUTE'
      ORDER BY t.created_at DESC
    `);

    res.json({
      success: true,
      data: disputes
    });
  } catch (error) {
    console.error('Get active disputes error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch active disputes'
    });
  }
};

// Get Transaction Logs
const getTransactionLogs = async (req, res) => {
  try {
    const { transactionId } = req.params;

    const [logs] = await db.execute(`
      SELECT
        tl.id,
        tl.transaction_id,
        tl.user_id,
        tl.action,
        tl.old_status,
        tl.new_status,
        tl.description,
        tl.created_at,
        u.username as user_username,
        u.role as user_role
      FROM transaction_logs tl
      LEFT JOIN users u ON tl.user_id = u.id
      WHERE tl.transaction_id = ?
      ORDER BY tl.created_at DESC
    `, [transactionId]);

    res.json({
      success: true,
      data: logs
    });
  } catch (error) {
    console.error('Get transaction logs error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch transaction logs'
    });
  }
};

// Get Top Merchants by Transaction Count
const getTopMerchants = async (req, res) => {
  try {
    // Get merchants with most completed transactions
    const [topMerchants] = await db.execute(`
      SELECT
        m.id,
        m.shop_name,
        m.username,
        m.total_completed_transactions,
        m.tier_level,
        m.balance,
        COUNT(t.id) as completed_transactions
      FROM merchants m
      LEFT JOIN transactions t ON m.id = t.merchant_id AND t.status = 'COMPLETED'
      GROUP BY m.id, m.shop_name, m.username, m.total_completed_transactions, m.tier_level, m.balance
      ORDER BY COUNT(t.id) DESC
      LIMIT 10
    `);

    res.json({
      success: true,
      data: topMerchants
    });
  } catch (error) {
    console.error('Get top merchants error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch top merchants'
    });
  }
};

// Update completed transaction count for merchant when transaction is completed
const updateMerchantTransactionCount = async (merchantId) => {
  try {
    // Increment the total completed transactions for the merchant
    await db.execute(`
      UPDATE merchants
      SET total_completed_transactions = COALESCE(total_completed_transactions, 0) + 1
      WHERE id = ?
    `, [merchantId]);
  } catch (error) {
    console.error('Update merchant transaction count error:', error);
  }
};

// Resolve Dispute
const resolveDispute = async (req, res) => {
  try {
    const { transactionId, verdict, reason } = req.body; // verdict: 'refund' or 'release'

    if (!transactionId || !verdict) {
      return res.status(400).json({
        success: false,
        message: 'Transaction ID and verdict are required'
      });
    }

    const connection = await db.getConnection();
    await connection.beginTransaction();

    try {
      // Get transaction details
      const [transactions] = await connection.execute(
        'SELECT * FROM transactions WHERE id = ? AND status = ?',
        [transactionId, 'DISPUTE']
      );

      if (transactions.length === 0) {
        await connection.rollback();
        return res.status(404).json({
          success: false,
          message: 'Dispute transaction not found'
        });
      }

      const transaction = transactions[0];

      if (verdict === 'refund') {
        // Refund to buyer's credit
        await connection.execute(
          'UPDATE users SET user_credit = user_credit + ? WHERE id = ?',
          [transaction.total_amount, transaction.buyer_id]
        );

        // Update transaction status
        await connection.execute(
          'UPDATE transactions SET status = ?, completed_at = NOW() WHERE id = ?',
          ['CANCELLED', transactionId]
        );

        // Add transaction log
        await connection.execute(
          `INSERT INTO transaction_logs (transaction_id, user_id, action, old_status, new_status, description)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [transactionId, req.user.id, 'dispute_resolved', 'DISPUTE', 'CANCELLED', `Admin verdict: ${reason || 'Refunded to buyer'}`]
        );
      } else if (verdict === 'release') {
        // Release to merchant
        await connection.execute(
          'UPDATE merchants SET balance = balance + ? WHERE id = ?',
          [transaction.amount_net, transaction.merchant_id]
        );

        // Update transaction status
        await connection.execute(
          'UPDATE transactions SET status = ?, completed_at = NOW() WHERE id = ?',
          ['COMPLETED', transactionId]
        );

        // Update user success count
        await connection.execute(
          'UPDATE users SET total_success_trx = total_success_trx + 1 WHERE id = ?',
          [transaction.buyer_id]
        );

        // Update merchant transaction count
        await updateMerchantTransactionCount(transaction.merchant_id);

        // Add transaction log
        await connection.execute(
          `INSERT INTO transaction_logs (transaction_id, user_id, action, old_status, new_status, description)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [transactionId, req.user.id, 'dispute_resolved', 'DISPUTE', 'COMPLETED', `Admin verdict: ${reason || 'Released to merchant'}`]
        );
      } else {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message: 'Invalid verdict'
        });
      }

      await connection.commit();

      res.json({
        success: true,
        message: 'Dispute resolved successfully'
      });
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('Resolve dispute error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to resolve dispute'
    });
  }
};

// Get Application Settings
const getSettings = async (req, res) => {
  try {
    const [settings] = await db.execute('SELECT * FROM settings');
    
    // Convert array to a key-value object
    const settingsObj = settings.reduce((obj, item) => {
      obj[item.setting_key] = item.setting_value;
      return obj;
    }, {});

    res.json({
      success: true,
      data: settingsObj
    });
  } catch (error) {
    console.error('Get settings error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch settings'
    });
  }
};

// Update Application Settings
const updateSettings = async (req, res) => {
  const settings = req.body;
  const connection = await db.getConnection();
  
  try {
    await connection.beginTransaction();

    for (const key in settings) {
      if (Object.hasOwnProperty.call(settings, key)) {
        const value = settings[key];
        await connection.execute(
          'UPDATE settings SET setting_value = ? WHERE setting_key = ?',
          [Array.isArray(value) ? JSON.stringify(value) : value, key]
        );
      }
    }

    await connection.commit();
    
    res.json({
      success: true,
      message: 'Settings updated successfully'
    });
  } catch (error) {
    await connection.rollback();
    console.error('Update settings error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update settings'
    });
  } finally {
    connection.release();
  }
};

module.exports = {
  getDashboardStats,
  getPendingMerchants,
  verifyMerchant,
  getPendingProducts,
  getProductImages,
  moderateProduct,
  getAllWTB,
  getPendingWTB,
  moderateWTB,
  getPendingWithdrawals,
  approveWithdrawal,
  getActiveDisputes,
  getTransactionLogs,
  resolveDispute,
  getTopMerchants,
  getSettings,
  updateSettings
};
