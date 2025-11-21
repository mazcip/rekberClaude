import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request interceptor - add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor - handle errors
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (error.response?.status === 401) {
      // Unauthorized - clear token and redirect to login
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error.response?.data || error.message);
  }
);

// Auth APIs
export const authAPI = {
  adminLogin: (credentials) => api.post('/auth/admin/login', credentials),
};

// Dashboard APIs
export const dashboardAPI = {
  getStats: () => api.get('/admin/dashboard/stats'),
};

// Merchant APIs
export const merchantAPI = {
  getPending: () => api.get('/admin/merchants/pending'),
  verify: (data) => api.post('/admin/verify-merchant', data),
};

// Product APIs
export const productAPI = {
  getPending: () => api.get('/admin/products/pending'),
  getImages: (productId) => api.get(`/admin/products/${productId}/images`),
  moderate: (data) => api.post('/admin/approve-product', data),
};

// WTB APIs
export const wtbAPI = {
  getAll: (status) => api.get('/admin/wtb', { params: { status } }),
  getPending: () => api.get('/admin/wtb/pending'),
  updateStatus: (requestId, status) => api.put(`/admin/wtb/${requestId}/status`, { status }),
};

// Withdrawal APIs
export const withdrawalAPI = {
  getPending: () => api.get('/admin/withdrawals'),
  approve: (formData) => api.post('/admin/approve-withdrawal', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
};

// Arbitration APIs
export const arbitrationAPI = {
  getActive: () => api.get('/admin/arbitration'),
  resolve: (data) => api.post('/admin/arbitration/resolve', data),
  getTransactionLogs: (transactionId) => api.get(`/admin/transactions/${transactionId}/logs`),
};

// Settings APIs
export const settingsAPI = {
  get: () => api.get('/admin/settings'),
  update: (data) => api.post('/admin/settings', data),
};

// Chat APIs
export const chatAPI = {
  getMessages: (roomId, params) => api.get(`/chats/${roomId}/messages`, { params }),
  uploadFile: (formData) => api.post('/chats/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
};

export default api;
