import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import MerchantVerification from './pages/MerchantVerification';
import ProductModeration from './pages/ProductModeration';

// Placeholder pages (to be implemented)
const WTBRequests = () => (
  <div className="card">
    <h2 className="text-2xl font-bold mb-4">WTB Requests</h2>
    <p className="text-gray-600">Feature coming soon...</p>
  </div>
);

const Withdrawals = () => (
  <div className="card">
    <h2 className="text-2xl font-bold mb-4">Withdrawals Management</h2>
    <p className="text-gray-600">Feature coming soon...</p>
  </div>
);

const Arbitration = () => (
  <div className="card">
    <h2 className="text-2xl font-bold mb-4">Arbitration / Disputes</h2>
    <p className="text-gray-600">Feature coming soon...</p>
  </div>
);

const Settings = () => (
  <div className="card">
    <h2 className="text-2xl font-bold mb-4">Settings</h2>
    <p className="text-gray-600">Feature coming soon...</p>
  </div>
);

// Protected Route Component
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="spinner"></div>
      </div>
    );
  }

  return isAuthenticated ? children : <Navigate to="/login" replace />;
};

// Public Route Component (redirect if already logged in)
const PublicRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="spinner"></div>
      </div>
    );
  }

  return !isAuthenticated ? children : <Navigate to="/" replace />;
};

function AppRoutes() {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <PublicRoute>
            <Login />
          </PublicRoute>
        }
      />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="merchants" element={<MerchantVerification />} />
        <Route path="products" element={<ProductModeration />} />
        <Route path="wtb" element={<WTBRequests />} />
        <Route path="withdrawals" element={<Withdrawals />} />
        <Route path="arbitration" element={<Arbitration />} />
        <Route path="settings" element={<Settings />} />
      </Route>
    </Routes>
  );
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
