# Rekber Backend API

Backend API server untuk platform Managed Marketplace & Escrow (Rekber).

## 📋 Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MySQL
- **Real-time**: Socket.io
- **Authentication**: JWT
- **File Upload**: Multer
- **Telegram Bot**: Telegraf
- **Payment Gateway**: Duitku (Mock)

## 🚀 Installation

### Prerequisites
- Node.js v16+
- MySQL 8.0
- Apache/Nginx (opsional)

### Steps

1. Install dependencies:
```bash
npm install
```

2. Configure environment variables:
   - Copy `.env` file dan sesuaikan dengan konfigurasi Anda
   - Database credentials
   - JWT secret
   - Telegram bot token

3. Import database:
```bash
mysql -u root -p < init.sql
```

4. Start server:
```bash
# Development
npm run dev

# Production
npm start
```

## 📡 API Endpoints

### Authentication
- `POST /api/auth/admin/login` - Admin login
- `POST /api/auth/merchant/register` - Merchant registration
- `POST /api/auth/merchant/login` - Merchant login
- `POST /api/auth/buyer/register` - Buyer registration
- `POST /api/auth/buyer/login` - Buyer login

### Admin Operations
- `GET /api/admin/dashboard/stats` - Dashboard statistics
- `GET /api/admin/merchants/pending` - Get pending merchants
- `POST /api/admin/verify-merchant` - Verify/reject merchant
- `GET /api/admin/products/pending` - Get pending products
- `POST /api/admin/approve-product` - Approve/reject product
- `GET /api/admin/wtb/pending` - Get pending WTB requests
- `PUT /api/admin/wtb/:requestId/status` - Update WTB status
- `GET /api/admin/withdrawals` - Get pending withdrawals
- `POST /api/admin/approve-withdrawal` - Approve withdrawal
- `GET /api/admin/arbitration` - Get active disputes
- `POST /api/admin/arbitration/resolve` - Resolve dispute

### Chat
- `GET /api/chats/:roomId/messages` - Get chat messages
- `POST /api/chats/upload` - Upload chat file

## 🔌 Socket.io Events

### Client → Server
- `joinRoom` - Join chat room
- `sendMessage` - Send message
- `typing` - User is typing
- `stopTyping` - User stopped typing
- `leaveRoom` - Leave room

### Server → Client
- `joinedRoom` - Room joined confirmation
- `newMessage` - New message received
- `userTyping` - User is typing
- `userStoppedTyping` - User stopped typing
- `error` - Error notification

## 🤖 Telegram Bot

Bot Commands:
- `/start` - Get chat ID
- `/help` - Show help

Bot akan mengirimkan:
- OTP untuk withdrawal
- Notifikasi approval merchant
- Notifikasi transaksi

## 📁 Project Structure

```
rekber-backend/
├── src/
│   ├── config/          # Database config
│   ├── controllers/     # Request handlers
│   ├── middleware/      # Auth, upload, etc.
│   ├── routes/          # API routes
│   ├── services/        # Telegram, Duitku, etc.
│   └── utils/           # Helper functions
├── public/
│   └── uploads/         # File storage
├── .env                 # Environment variables
├── server.js            # Main server file
└── package.json
```

## 🔐 Default Admin Account

**Username**: `bhara`  
**Password**: `password123`  
(Hash: `$2b$10$6ZKbb4Cc8.WK8VM7VH9lxe4oFY.U62rAoq4Jq1YbB.8Yq3FQvVqZC`)

## 🛡️ Security Notes

1. Change JWT_SECRET in production
2. Use HTTPS in production
3. Enable rate limiting
4. Validate all user inputs
5. Regular security audits

## 📝 Environment Variables

```env
PORT=3000
NODE_ENV=development

DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=rekber_app_db

JWT_SECRET=your_secret_key
JWT_EXPIRES_IN=7d

TELEGRAM_BOT_TOKEN=your_bot_token

DUITKU_MERCHANT_CODE=MOCK_MERCHANT
DUITKU_API_KEY=mock_api_key_12345
DUITKU_CALLBACK_URL=http://localhost:3000/api/payment/callback

FRONTEND_URL=http://localhost:3001
```

## 📞 Support

For issues and questions, contact the development team.
