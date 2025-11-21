-- Create Database
CREATE DATABASE IF NOT EXISTS rekber_app_db;
USE rekber_app_db;

-- 1. Table Users (Induk)
CREATE TABLE users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(100) UNIQUE NULL,
    username VARCHAR(50) UNIQUE NULL,
    password_hash VARCHAR(255) NULL,
    role ENUM('admin', 'merchant', 'buyer') NOT NULL,
    telegram_chat_id VARCHAR(50),
    otp_code VARCHAR(6) NULL, -- For Telegram verification OTP/Withdrawal
    otp_expires_at DATETIME NULL, -- OTP expiry time
    buyer_tier ENUM('bronze', 'silver', 'gold', 'platinum') DEFAULT 'bronze',
    total_success_trx INT DEFAULT 0,
    user_credit DECIMAL(15,2) DEFAULT 0.00, -- NEW: Buyer Credit Balance for Voucher Redemption
    is_active BOOLEAN DEFAULT FALSE, -- Account status control (KYC Approval)
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 2. Table Settings (Dynamic Admin Configuration)
CREATE TABLE settings (
    setting_key VARCHAR(50) PRIMARY KEY,
    setting_value TEXT,
    description VARCHAR(255)
);

-- Insert Default Settings
INSERT INTO settings (setting_key, setting_value, description) VALUES
('admin_bank_list', '["BCA", "MANDIRI", "BRI", "BNI"]', 'Daftar Bank Admin'),
('interbank_fee', '2500', 'Biaya admin beda bank'),
('admin_fee_default', '5000', 'Biaya admin standar aplikasi'),
('buyer_tier_silver_discount', '1000', 'Potongan diskon silver'),
('buyer_tier_gold_discount', '2500', 'Potongan diskon gold'),
('buyer_tier_platinum_discount', '3000', 'Potongan diskon platinum'),
('merchant_tier_threshold_silver', '10', 'Threshold for Silver tier'),
('merchant_tier_threshold_gold', '50', 'Threshold for Gold tier'),
('merchant_tier_threshold_platinum', '100', 'Threshold for Platinum tier');

-- 3. Table Merchants (Seller Profile)
CREATE TABLE merchants (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    username VARCHAR(30) UNIQUE NOT NULL,
    shop_name VARCHAR(100) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    address TEXT NOT NULL,
    phone_number VARCHAR(20) NOT NULL,
    ktp_image_url VARCHAR(255), -- URL for KYC Verification
    ijazah_image_url VARCHAR(255), -- URL for KYC Verification
    balance DECIMAL(15,2) DEFAULT 0.00,
    total_completed_transactions INT DEFAULT 0,
    tier_level ENUM('bronze', 'silver', 'gold', 'platinum') DEFAULT 'bronze',
    bank_name VARCHAR(50), -- Locked Bank Data
    bank_acc_no VARCHAR(50),
    bank_acc_name VARCHAR(100),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 4. Table Categories (Hierarchical)
CREATE TABLE categories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(50) NOT NULL,
    parent_id INT NULL,
    icon_url VARCHAR(255),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (parent_id) REFERENCES categories(id) ON DELETE SET NULL
);

-- 5. Table Products
CREATE TABLE products (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    merchant_id BIGINT NOT NULL,
    category_id INT NOT NULL,
    name VARCHAR(200) NOT NULL, -- Product Name (Used by Controller)
    description TEXT,
    price DECIMAL(15,2) NOT NULL,
    stock INT DEFAULT 0,
    is_digital BOOLEAN DEFAULT TRUE,
    status ENUM('pending', 'active', 'rejected', 'banned') DEFAULT 'pending',
    thumbnail_url VARCHAR(255), -- Main Photo (for performance in loading lists)
    admin_note VARCHAR(255),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (merchant_id) REFERENCES merchants(id) ON DELETE CASCADE,
    FOREIGN KEY (category_id) REFERENCES categories(id)
);

-- 5.1 Table Product Images (Gallery)
CREATE TABLE product_images (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    product_id BIGINT NOT NULL,
    image_url VARCHAR(255) NOT NULL,
    sort_order INT DEFAULT 0, -- For display ordering
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

-- 6. Table WTB Requests (Request Barang)
CREATE TABLE wtb_requests (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    buyer_id BIGINT NOT NULL,
    category_id INT NOT NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    budget_min DECIMAL(15,2),
    budget_max DECIMAL(15,2),
    status ENUM('pending', 'active', 'rejected', 'closed') DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (buyer_id) REFERENCES users(id),
    FOREIGN KEY (category_id) REFERENCES categories(id)
);

-- 7. Table Transactions (Core Rekber)
CREATE TABLE transactions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    invoice_number VARCHAR(50) UNIQUE NOT NULL, -- Unique transaction number
    buyer_id BIGINT NOT NULL,
    merchant_id BIGINT NOT NULL,
    product_id BIGINT NOT NULL,
    quantity INT NOT NULL DEFAULT 1,

    -- Financial Details (Required for Audit)
    price_per_item DECIMAL(15,2) NOT NULL,
    subtotal DECIMAL(15,2) NOT NULL,
    app_fee DECIMAL(10,2) NOT NULL, -- Admin Application Fee (Profit)
    tier_discount DECIMAL(10,2) NOT NULL, -- Buyer Tier Discount
    gateway_fee DECIMAL(10,2) NOT NULL, -- Payment Gateway Fee
    total_amount DECIMAL(15,2) NOT NULL, -- Total paid by Buyer
    amount_net DECIMAL(15,2) NOT NULL, -- Net for Merchant

    payment_method VARCHAR(50),

    -- Status & Due Date
    status ENUM('UNPAID', 'PAID', 'PROCESSING', 'SHIPPED', 'COMPLETED', 'COMPLAIN', 'CANCELLED', 'DISPUTE', 'FAILED', 'EXPIRED') DEFAULT 'UNPAID',
    duitku_ref VARCHAR(100), -- Payment Gateway Reference ID
    due_date DATETIME NULL, -- Payment deadline

    shipping_address TEXT,
    shipping_city VARCHAR(100),
    shipping_postal_code VARCHAR(10),
    shipping_service VARCHAR(100),

    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    completed_at DATETIME NULL, -- Completion time (Financial report reference)
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    FOREIGN KEY (buyer_id) REFERENCES users(id),
    FOREIGN KEY (merchant_id) REFERENCES merchants(id),
    FOREIGN KEY (product_id) REFERENCES products(id)
);

-- 8. Table Reviews & Withdrawals
CREATE TABLE reviews (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    transaction_id BIGINT NOT NULL, -- FK to transactions.id
    product_id BIGINT NOT NULL,
    rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment TEXT,
    reply_comment TEXT,
    is_anonymous BOOLEAN DEFAULT FALSE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (transaction_id) REFERENCES transactions(id),
    FOREIGN KEY (product_id) REFERENCES products(id)
);

CREATE TABLE withdrawals (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    merchant_id BIGINT NOT NULL,
    amount DECIMAL(15,2) NOT NULL,
    fee_deducted DECIMAL(10,2) DEFAULT 0, -- Interbank transfer fee
    status ENUM('PENDING', 'APPROVED', 'REJECTED') DEFAULT 'PENDING',
    proof_image VARCHAR(255), -- Admin transfer proof (URL)
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (merchant_id) REFERENCES merchants(id)
);

-- 9. NEW: VOUCHER Table (Admin Settings)
CREATE TABLE vouchers (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    code VARCHAR(30) UNIQUE NOT NULL, -- Unique code entered by buyer
    value DECIMAL(15,2) NOT NULL, -- Balance amount received
    admin_user_id BIGINT NOT NULL, -- Admin who created
    expires_at DATETIME NULL, -- Usage deadline
    is_active BOOLEAN DEFAULT TRUE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (admin_user_id) REFERENCES users(id)
);

-- 10. NEW: VOUCHER USAGES Table (Usage Log)
CREATE TABLE voucher_usages (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    voucher_id BIGINT NOT NULL,
    user_id BIGINT NOT NULL, -- ID Buyer who redeemed
    redeemed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (voucher_id) REFERENCES vouchers(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    -- UNIQUE INDEX: Ensure 1 voucher can only be used 1x by 1 user
    UNIQUE KEY unique_user_voucher (voucher_id, user_id)
);

-- 11. Table CHAT MESSAGES (Real-time Communication)
CREATE TABLE chat_messages (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    room_id VARCHAR(100) NOT NULL, -- Could be transaction_id or other room identifiers
    room_type ENUM('transaction', 'arbitrase', 'support') NOT NULL, -- Type of chat room
    sender_id BIGINT NOT NULL,
    message TEXT NOT NULL,
    message_type ENUM('text', 'image', 'file', 'system') DEFAULT 'text',
    attachment_url VARCHAR(255) NULL, -- URL for uploaded images/files
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (sender_id) REFERENCES users(id)
);

-- 12. Table TRANSACTION LOGS (Audit Trail)
CREATE TABLE transaction_logs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    transaction_id BIGINT NOT NULL,
    user_id BIGINT,
    action VARCHAR(50) NOT NULL, -- e.g., 'created', 'paid', 'completed', 'cancelled', 'dispute'
    old_status ENUM('UNPAID', 'PAID', 'PROCESSING', 'SHIPPED', 'COMPLETED', 'COMPLAIN', 'CANCELLED', 'DISPUTE', 'FAILED', 'EXPIRED'),
    new_status ENUM('UNPAID', 'PAID', 'PROCESSING', 'SHIPPED', 'COMPLETED', 'COMPLAIN', 'CANCELLED', 'DISPUTE', 'FAILED', 'EXPIRED'),
    description TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (transaction_id) REFERENCES transactions(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Indexing for Performance
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_telegram_chat_id ON users(telegram_chat_id);
CREATE INDEX idx_product_status ON products(status);
CREATE INDEX idx_product_merchant_id ON products(merchant_id);
CREATE INDEX idx_product_category_id ON products(category_id);
CREATE INDEX idx_trx_status ON transactions(status);
CREATE INDEX idx_trx_invoice_number ON transactions(invoice_number);
CREATE INDEX idx_trx_buyer_id ON transactions(buyer_id);
CREATE INDEX idx_trx_merchant_id ON transactions(merchant_id);
CREATE INDEX idx_trx_product_id ON transactions(product_id);
CREATE INDEX idx_merchant_username ON merchants(username);
CREATE INDEX idx_merchant_user_id ON merchants(user_id);
CREATE INDEX idx_chat_messages_room ON chat_messages(room_id, room_type);
CREATE INDEX idx_chat_messages_sender ON chat_messages(sender_id);
CREATE INDEX idx_chat_messages_created_at ON chat_messages(created_at);
CREATE INDEX idx_transaction_logs_trx_id ON transaction_logs(transaction_id);
CREATE INDEX idx_transaction_logs_user_id ON transaction_logs(user_id);
CREATE INDEX idx_wtb_requests_buyer_id ON wtb_requests(buyer_id);
CREATE INDEX idx_wtb_requests_category_id ON wtb_requests(category_id);
CREATE INDEX idx_reviews_product_id ON reviews(product_id);
CREATE INDEX idx_reviews_transaction_id ON reviews(transaction_id);
CREATE INDEX idx_vouchers_code ON vouchers(code);
CREATE INDEX idx_vouchers_admin_user_id ON vouchers(admin_user_id);

-- Add default admin users
INSERT INTO users (email, username, password_hash, role, is_active) VALUES
('admin@rekber.com', 'bhara', '$2b$10$6ZKbb4Cc8.WK8VM7VH9lxe4oFY.U62rAoq4Jq1YbB.8Yq3FQvVqZC', 'admin', TRUE),
('newadmin@rekber.com', 'admin', '$2b$10$dkfd1pNhPVlx.Owp.IcOlux3bTtrLwaOANL6Mg8AfWvRgaWV5aKcq', 'admin', TRUE);