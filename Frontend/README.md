# Rekber Admin Panel

Modern and responsive admin panel untuk platform Rekber Managed Marketplace.

## 📋 Features

- ✅ **Dashboard** - Statistics dan overview platform
- ✅ **Merchant Verification** - Review dan approve merchant registrations
- ✅ **Product Moderation** - Approve/reject product listings
- 🚧 **WTB Moderation** - Manage Want To Buy requests
- 🚧 **Withdrawal Management** - Process merchant withdrawals
- 🚧 **Arbitration** - Resolve disputes dengan real-time chat
- 🚧 **Settings** - Platform configuration

## 🚀 Tech Stack

- **Framework**: React 18
- **Build Tool**: Vite
- **Styling**: Tailwind CSS
- **Routing**: React Router v6
- **HTTP Client**: Axios
- **Real-time**: Socket.io Client
- **Icons**: Lucide React
- **Date/Time**: Moment.js

## 🛠️ Installation

### Prerequisites
- Node.js v16+
- Backend API running on port 3000

### Steps

1. Install dependencies:
```bash
npm install
```

2. Configure environment:
   - Edit `.env` file if needed
   - Ensure backend API is accessible

3. Start development server:
```bash
npm run dev
```

4. Open browser:
```
http://localhost:3001
```

## 🔐 Default Login

**Username**: `bhara`  
**Password**: `password123`

## 📁 Project Structure

```
Frontend/
├── src/
│   ├── components/      # Reusable components
│   │   └── Layout.jsx   # Main layout dengan sidebar
│   ├── pages/           # Page components
│   │   ├── Login.jsx
│   │   ├── Dashboard.jsx
│   │   ├── MerchantVerification.jsx
│   │   └── ProductModeration.jsx
│   ├── context/         # React Context
│   │   └── AuthContext.jsx
│   ├── services/        # API services
│   │   └── api.js
│   ├── utils/           # Helper functions
│   ├── App.jsx          # Main app component
│   ├── main.jsx         # Entry point
│   └── index.css        # Global styles
├── public/              # Static assets
├── index.html           # HTML template
├── package.json
├── vite.config.js
└── tailwind.config.js
```

## 🎨 UI Components

### Custom Tailwind Classes
- `.btn` - Base button
- `.btn-primary` - Primary button
- `.btn-success` - Success button
- `.btn-danger` - Danger button
- `.card` - Card container
- `.input` - Input field
- `.table` - Table styling

### Layout
- Responsive sidebar
- Collapsible menu
- User profile section
- Clean and modern design

## 📡 API Integration

All API calls go through the centralized `services/api.js`:

```javascript
import { merchantAPI } from '../services/api';

// Get pending merchants
const response = await merchantAPI.getPending();

// Verify merchant
await merchantAPI.verify({ user_id, action: 'approve' });
```

## 🔄 State Management

Using React Context API for global state:
- **AuthContext**: User authentication state
- Axios interceptors for automatic token handling
- Automatic redirect on 401 Unauthorized

## 🚧 TODO Features

- [ ] WTB Request moderation
- [ ] Withdrawal approval dengan proof upload
- [ ] Real-time arbitration chat
- [ ] Advanced settings management
- [ ] User management
- [ ] Category CRUD
- [ ] Voucher management
- [ ] Report generation
- [ ] Activity logs

## 🐛 Troubleshooting

### Backend Connection Issues
```bash
# Check if backend is running
curl http://localhost:3000/api/health
```

### CORS Errors
- Vite proxy configured in `vite.config.js`
- Backend CORS allows `http://localhost:3001`

### Build Issues
```bash
# Clear cache and reinstall
rm -rf node_modules package-lock.json
npm install
```

## 📞 Support

For issues and questions, contact the development team.
