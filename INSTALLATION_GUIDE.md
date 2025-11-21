# 📦 INSTALLATION GUIDE - Rekber SaaS Platform

Panduan lengkap instalasi dan setup platform Rekber.

## 📋 System Requirements

- **Operating System**: Windows, macOS, or Linux
- **Node.js**: v16.0.0 or higher
- **MySQL**: 8.0 or higher
- **RAM**: Minimum 4GB
- **Disk Space**: Minimum 2GB free

## 🔧 Pre-Installation Checklist

- [ ] Node.js installed
- [ ] MySQL installed and running
- [ ] Git installed (optional)
- [ ] Code editor (VS Code recommended)
- [ ] Terminal/Command Prompt access

## 📥 Step-by-Step Installation

### STEP 1: Database Setup

#### 1.1 Start MySQL Service

**Windows (XAMPP)**:
```bash
# Start XAMPP Control Panel
# Click "Start" for MySQL
```

**Linux**:
```bash
sudo systemctl start mysql
sudo systemctl enable mysql
```

**macOS**:
```bash
mysql.server start
```

#### 1.2 Create Database

```bash
# Login to MySQL
mysql -u root -p
# Enter your MySQL password

# Create database (if not exists)
CREATE DATABASE IF NOT EXISTS rekber_app_db;
```

#### 1.3 Import Schema

**Option A: From MySQL prompt**:
```sql
USE rekber_app_db;
SOURCE /path/to/init.sql;
```

**Option B: From command line**:
```bash
mysql -u root -p rekber_app_db < init.sql
```

#### 1.4 Verify Database

```sql
USE rekber_app_db;
SHOW TABLES;
# Should show 12+ tables

# Check default admin user
SELECT * FROM users WHERE role = 'admin';
```

### STEP 2: Backend Installation

#### 2.1 Navigate to Backend Directory

```bash
cd rekber-backend
```

#### 2.2 Install Dependencies

```bash
npm install
```

**If you encounter errors**:
```bash
# Clear npm cache
npm cache clean --force

# Delete node_modules and reinstall
rm -rf node_modules package-lock.json
npm install
```

#### 2.3 Configure Environment

File `.env` sudah dikonfigurasi. Verify settings:

```env
# Database Configuration
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=         # Enter your MySQL password here if any
DB_NAME=rekber_app_db

# Server
PORT=3000

# JWT Secret (CHANGE IN PRODUCTION!)
JWT_SECRET=rekber_super_secret_key_2024_change_in_production

# Telegram Bot
TELEGRAM_BOT_TOKEN=8346301808:AAGUhV5lIMfJ7d9d5uCB6RVWcnBIdwh8VNg

# Frontend URL
FRONTEND_URL=http://localhost:3001
```

**Important**: Update `DB_PASSWORD` if your MySQL has a password!

#### 2.4 Start Backend Server

```bash
# Development mode (with auto-reload)
npm run dev

# Production mode
npm start
```

**Expected Output**:
```
=================================
🚀 Rekber Backend Server Started
=================================
📡 API Server: http://localhost:3000
🔌 Socket.io: ws://localhost:3000
🗄️  Database: MySQL (rekber_app_db)
✅ MySQL Database connected successfully!
🤖 Telegram Bot: Active
✅ Telegram Bot started successfully!
🌍 Environment: development
=================================
```

#### 2.5 Test Backend

Open new terminal:
```bash
# Health check
curl http://localhost:3000/api/health

# Should return:
# {"success":true,"message":"Rekber API is running","timestamp":"..."}
```

### STEP 3: Frontend Installation

#### 3.1 Open New Terminal

Keep backend running, open new terminal window.

#### 3.2 Navigate to Frontend Directory

```bash
cd Frontend
```

#### 3.3 Install Dependencies

```bash
npm install
```

**If you encounter errors**:
```bash
npm cache clean --force
rm -rf node_modules package-lock.json
npm install
```

#### 3.4 Configure Environment

File `.env` sudah dikonfigurasi:

```env
VITE_API_URL=http://localhost:3000/api
VITE_SOCKET_URL=http://localhost:3000
```

#### 3.5 Start Frontend Server

```bash
npm run dev
```

**Expected Output**:
```
  VITE v5.0.8  ready in 500 ms

  ➜  Local:   http://localhost:3001/
  ➜  Network: use --host to expose
  ➜  press h to show help
```

#### 3.6 Access Admin Panel

Open browser: **http://localhost:3001**

### STEP 4: First Login

#### 4.1 Login Credentials

- **URL**: http://localhost:3001/login
- **Username**: `bhara`
- **Password**: `password123`

#### 4.2 After Login

You should see:
- Dashboard with statistics
- Sidebar menu with all features
- User profile in bottom left

## ✅ Post-Installation Verification

### Test Checklist

- [ ] Backend running on port 3000
- [ ] Frontend running on port 3001
- [ ] Can access login page
- [ ] Can login with admin credentials
- [ ] Dashboard loads with data
- [ ] Can navigate to different pages
- [ ] MySQL database connected
- [ ] Telegram bot active (check backend console)

### Test API Endpoints

```bash
# Get dashboard stats (requires token)
curl -X GET http://localhost:3000/api/admin/dashboard/stats \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

## 🔥 Common Issues & Solutions

### Issue 1: Backend Won't Start

**Error**: `Error: connect ECONNREFUSED 127.0.0.1:3306`

**Solution**:
```bash
# Check if MySQL is running
sudo systemctl status mysql

# Start MySQL
sudo systemctl start mysql
```

### Issue 2: Database Connection Failed

**Error**: `Access denied for user 'root'@'localhost'`

**Solution**:
1. Check MySQL password in `.env`
2. Try without password (if no password set):
   ```env
   DB_PASSWORD=
   ```
3. Reset MySQL password if needed

### Issue 3: Port Already in Use

**Error**: `Error: listen EADDRINUSE: address already in use :::3000`

**Solution**:
```bash
# Find process using port
lsof -i :3000  # or :3001 for frontend

# Kill process
kill -9 PID

# Or change port in .env
PORT=3001
```

### Issue 4: npm install Fails

**Error**: Various npm errors

**Solution**:
```bash
# Clear npm cache
npm cache clean --force

# Update npm
npm install -g npm@latest

# Use legacy peer deps
npm install --legacy-peer-deps

# Try yarn instead
npm install -g yarn
yarn install
```

### Issue 5: Frontend Shows Blank Page

**Solution**:
1. Check browser console for errors
2. Verify backend is running
3. Check CORS settings
4. Clear browser cache (Ctrl + Shift + Del)
5. Try incognito/private mode

### Issue 6: CORS Errors

**Solution**:
1. Verify `FRONTEND_URL` in backend `.env`
2. Check Vite proxy in `vite.config.js`
3. Ensure both servers are running
4. Clear browser cache

## 🚀 Running in Production

### Backend (PM2)

```bash
# Install PM2
npm install -g pm2

# Start with PM2
pm2 start server.js --name rekber-api

# Auto-restart on system reboot
pm2 startup
pm2 save
```

### Frontend (Build & Deploy)

```bash
# Build for production
npm run build

# Serve with nginx or Apache
# Or use Vercel/Netlify for deployment
```

### Database Security

```sql
# Create dedicated MySQL user
CREATE USER 'rekber_user'@'localhost' IDENTIFIED BY 'strong_password';
GRANT ALL PRIVILEGES ON rekber_app_db.* TO 'rekber_user'@'localhost';
FLUSH PRIVILEGES;
```

Update `.env`:
```env
DB_USER=rekber_user
DB_PASSWORD=strong_password
```

## 📱 Telegram Bot Setup

### Get Your Chat ID

1. Search your bot in Telegram
2. Send `/start` command
3. Bot will reply with your Chat ID
4. Use this Chat ID to bind merchant accounts

### Test OTP

Bot will send:
- OTP codes for withdrawals
- Merchant approval notifications
- Transaction alerts

## 🧪 Testing the Platform

### Create Test Merchant

1. Use Postman or curl:
```bash
curl -X POST http://localhost:3000/api/auth/merchant/register \
  -F "username=testmerchant" \
  -F "password=test123" \
  -F "shop_name=Test Shop" \
  -F "full_name=John Doe" \
  -F "address=Test Address" \
  -F "phone_number=081234567890" \
  -F "bank_name=BCA" \
  -F "bank_acc_no=1234567890" \
  -F "bank_acc_name=John Doe" \
  -F "ktp_image=@/path/to/ktp.jpg" \
  -F "ijazah_image=@/path/to/ijazah.jpg"
```

2. Go to Admin Panel → Merchant Verification
3. Review and approve the merchant

## 📚 Additional Resources

### API Documentation
- Full API docs: `rekber-backend/README.md`
- Endpoint reference in main README

### Frontend Documentation
- Component structure: `Frontend/README.md`
- Page layouts and routing

### Database Schema
- ERD and relationships in `init.sql`
- All table structures documented

## 🆘 Need Help?

### Debug Mode

Enable verbose logging:

**Backend**:
```env
NODE_ENV=development
DEBUG=*
```

**Frontend**:
Open browser DevTools (F12) → Console tab

### Logs Location

- **Backend**: Terminal output
- **Frontend**: Browser console
- **MySQL**: `/var/log/mysql/error.log`

### Support Channels

1. Check README files in each directory
2. Review this installation guide
3. Check GitHub issues (if applicable)
4. Contact development team

## 🎉 Success!

If all steps completed successfully, you now have:

✅ Backend API running on port 3000  
✅ Frontend Admin Panel on port 3001  
✅ MySQL database configured  
✅ Telegram bot active  
✅ Admin account ready  

**Next Steps**:
1. Explore the admin panel
2. Create test merchants
3. Test product moderation
4. Review API documentation
5. Start building mobile app

---

**Happy Building! 🚀**

For any issues, refer to the troubleshooting section or contact support.
