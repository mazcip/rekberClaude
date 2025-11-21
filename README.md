# 🚀 Rekber SaaS - Managed Marketplace & Escrow Platform

Platform marketplace yang aman dengan sistem escrow untuk melindungi pembeli dan penjual dalam transaksi digital dan fisik.

## 📋 Overview

Rekber adalah platform managed marketplace dengan fitur:
- **Managed**: Merchant dan produk harus diverifikasi admin
- **Escrow**: Dana ditahan sistem sampai buyer konfirmasi terima barang
- **Real-time Arbitration**: Penyelesaian dispute via chat
- **Multi-tier System**: Buyer dan merchant tier dengan benefit berbeda
- **KYC Verification**: Verifikasi KTP & Ijazah untuk merchant

## 🏗️ Architecture

```
rekber-saas/
├── rekber-backend/          # Backend API Server (Express.js)
├── Frontend/                # Admin Panel (React + Vite)
└── README.md               # This file
```

### Technology Stack

#### Backend
- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MySQL 8.0
- **Real-time**: Socket.io
- **Authentication**: JWT
- **File Upload**: Multer
- **Telegram Bot**: Telegraf
- **Payment Gateway**: Duitku (Mock)

#### Frontend (Admin Panel)
- **Framework**: React 18
- **Build Tool**: Vite
- **Styling**: Tailwind CSS
- **Routing**: React Router v6
- **HTTP Client**: Axios
- **Real-time**: Socket.io Client
- **Icons**: Lucide React

## 🚀 Quick Start

### Prerequisites

- Node.js v16 or higher
- MySQL 8.0
- Apache/Nginx (optional)
- Telegram Bot Token (provided in .env)

### Installation Steps

#### 1. Database Setup

```bash
# Login to MySQL
mysql -u root -p

# Import database schema
mysql -u root -p < init.sql

# Verify database
USE rekber_app_db;
SHOW TABLES;
```

#### 2. Backend Setup

```bash
cd rekber-backend

# Install dependencies
npm install

# Configure environment (already configured)
# Edit .env if needed

# Start backend server
npm run dev
```

Backend will run on: **http://localhost:3000**

#### 3. Frontend Setup

```bash
cd Frontend

# Install dependencies
npm install

# Configure environment (already configured)
# Edit .env if needed

# Start development server
npm run dev
```

Frontend will run on: **http://localhost:3001**

## 🔐 Default Credentials

### Admin Login
- **Username**: `bhara`
- **Password**: `password123`
- **URL**: http://localhost:3001/login

## 📡 API Endpoints

### Base URL
```
http://localhost:3000/api
```

### Key Endpoints

**Authentication**
- `POST /auth/admin/login` - Admin login
- `POST /auth/merchant/register` - Merchant registration
- `POST /auth/merchant/login` - Merchant login
- `POST /auth/buyer/register` - Buyer registration
- `POST /auth/buyer/login` - Buyer login

**Admin Operations**
- `GET /admin/dashboard/stats` - Dashboard statistics
- `GET /admin/merchants/pending` - Get pending merchants
- `POST /admin/verify-merchant` - Verify/reject merchant
- `GET /admin/products/pending` - Get pending products
- `POST /admin/approve-product` - Moderate product
- `GET /admin/withdrawals` - Get pending withdrawals
- `POST /admin/approve-withdrawal` - Process withdrawal
- `GET /admin/arbitration` - Get active disputes
- `POST /admin/arbitration/resolve` - Resolve dispute

**Chat**
- `GET /chats/:roomId/messages` - Get chat messages
- `POST /chats/upload` - Upload chat file

## 🤖 Telegram Bot

Bot Token: `8346301808:AAGUhV5lIMfJ7d9d5uCB6RVWcnBIdwh8VNg`

### Commands
- `/start` - Get your Telegram Chat ID
- `/help` - Show help message

### Features
- OTP untuk withdrawal merchant
- Notifikasi approval merchant
- Notifikasi transaksi

### Usage
1. Search `@YourBotName` di Telegram
2. Klik `/start` untuk mendapatkan Chat ID
3. Gunakan Chat ID untuk binding di aplikasi

## 💳 Payment Gateway (Mock Duitku)

Mock payment gateway sudah terintegrasi:
- Semua payment methods tersedia (VA, QRIS, dll)
- Generate mock transaction reference
- Simulate payment callback
- Callback URL configurable via Admin Panel (future feature)

## 📁 Project Structure

### Backend Structure
```
rekber-backend/
├── src/
│   ├── config/          # Database configuration
│   ├── controllers/     # Request handlers
│   │   ├── authController.js
│   │   ├── adminController.js
│   │   └── chatController.js
│   ├── middleware/      # Auth, upload, etc.
│   ├── routes/          # API routes
│   ├── services/        # Telegram, Duitku
│   └── utils/
├── public/
│   └── uploads/         # File storage
├── .env
├── server.js
└── package.json
```

### Frontend Structure
```
Frontend/
├── src/
│   ├── components/      # Reusable components
│   ├── pages/           # Page components
│   ├── context/         # State management
│   ├── services/        # API services
│   ├── App.jsx
│   └── main.jsx
├── public/
├── index.html
└── package.json
```

## ✨ Features Implemented

### Backend ✅
- [x] Authentication (Admin, Merchant, Buyer)
- [x] MySQL Database with proper schema
- [x] File upload (KTP, Ijazah, Products)
- [x] JWT Authentication
- [x] Telegram Bot integration
- [x] Mock Payment Gateway
- [x] Socket.io for real-time chat
- [x] Admin APIs (Dashboard, Verification, Moderation)

### Frontend (Admin Panel) ✅
- [x] Login system
- [x] Responsive layout with sidebar
- [x] Dashboard with statistics
- [x] Merchant verification (View KYC, Approve/Reject)
- [x] Product moderation (View images, Approve/Reject/Ban)
- [ ] WTB moderation
- [ ] Withdrawal management
- [ ] Arbitration with real-time chat
- [ ] Settings management

### Mobile App (Flutter) 🚧
- [ ] Coming soon...

## 🧪 Testing

### Test Backend
```bash
# Health check
curl http://localhost:3000/api/health

# Admin login
curl -X POST http://localhost:3000/api/auth/admin/login \
  -H "Content-Type: application/json" \
  -d '{"username":"bhara","password":"password123"}'
```

### Test Frontend
1. Open http://localhost:3001
2. Login with admin credentials
3. Navigate through dashboard
4. Try merchant verification
5. Try product moderation

## 🔧 Configuration

### Backend Environment Variables
```env
PORT=3000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=rekber_app_db
JWT_SECRET=rekber_super_secret_key
TELEGRAM_BOT_TOKEN=8346301808:AAGUhV5lIMfJ7d9d5uCB6RVWcnBIdwh8VNg
FRONTEND_URL=http://localhost:3001
```

### Frontend Environment Variables
```env
VITE_API_URL=http://localhost:3000/api
VITE_SOCKET_URL=http://localhost:3000
```

## 🐛 Troubleshooting

### MySQL Connection Failed
```bash
# Check MySQL is running
sudo systemctl status mysql

# Check credentials in .env
# Ensure database exists
mysql -u root -p -e "SHOW DATABASES;"
```

### Backend Won't Start
```bash
# Check port 3000 is available
lsof -i :3000

# Clear and reinstall
rm -rf node_modules package-lock.json
npm install
```

### Frontend Won't Start
```bash
# Check port 3001 is available
lsof -i :3001

# Clear Vite cache
rm -rf node_modules .vite
npm install
```

### CORS Issues
- Ensure backend FRONTEND_URL matches frontend URL
- Check Vite proxy configuration
- Verify backend CORS settings

## 📈 Future Enhancements

- [ ] Complete WTB moderation page
- [ ] Withdrawal approval with proof upload
- [ ] Real-time arbitration chat interface
- [ ] Settings management (dynamic fees, tiers)
- [ ] Category CRUD
- [ ] Voucher management
- [ ] Advanced analytics and reports
- [ ] Email notifications
- [ ] Activity logs
- [ ] Mobile app (Flutter)

## 🤝 Contributing

This is a proprietary project. For contributions, please contact the development team.

## 📞 Support

For issues and questions:
- Check the troubleshooting section
- Review API documentation in backend README
- Contact development team

## 📄 License

Proprietary - All rights reserved

---

**Happy Coding! 🚀**
