import { useState, useEffect } from 'react';
import { dashboardAPI } from '../services/api';
import { Users, Package, DollarSign, Scale, TrendingUp, ShoppingCart, Eye, EyeOff } from 'lucide-react';

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showRevenue, setShowRevenue] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const response = await dashboardAPI.getStats();
      if (response.success) {
        setStats(response.data);
      }
    } catch (error) {
      console.error('Failed to load stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full py-12">
        <div className="spinner"></div>
      </div>
    );
  }

  const statCards = [
    {
      title: 'Pending Merchants',
      value: stats?.pending?.pending_merchants || 0,
      icon: Users,
      color: 'bg-blue-500',
      link: '/merchants'
    },
    {
      title: 'Pending Products',
      value: stats?.pending?.pending_products || 0,
      icon: Package,
      color: 'bg-purple-500',
      link: '/products'
    },
    {
      title: 'Pending Withdrawals',
      value: stats?.pending?.pending_withdrawals || 0,
      icon: DollarSign,
      color: 'bg-green-500',
      link: '/withdrawals'
    },
    {
      title: 'Active Disputes',
      value: stats?.pending?.active_disputes || 0,
      icon: Scale,
      color: 'bg-red-500',
      link: '/arbitration'
    },
    {
      title: 'Pending WTB',
      value: stats?.pending?.pending_wtb || 0,
      icon: ShoppingCart,
      color: 'bg-yellow-500',
      link: '/wtb'
    }
  ];

  const formatCurrency = (amount) => {
    if (!showRevenue) return '••••••••';
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(amount || 0);
  };

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Dashboard</h1>
        <p className="text-gray-600">Welcome back! Here's what's happening with your platform today.</p>
      </div>

      {/* Pending Items Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6 mb-8">
        {statCards.map((card, index) => {
          const Icon = card.icon;
          return (
            <div
              key={index}
              className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-shadow duration-200 cursor-pointer"
              onClick={() => window.location.href = card.link}
            >
              <div className="flex items-center justify-between mb-4">
                <div className={`${card.color} p-3 rounded-lg`}>
                  <Icon className="text-white" size={24} />
                </div>
              </div>
              <h3 className="text-gray-500 text-sm font-medium mb-1">{card.title}</h3>
              <p className="text-3xl font-bold text-gray-900">{card.value}</p>
            </div>
          );
        })}
      </div>

      {/* Revenue Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="bg-green-100 p-3 rounded-lg">
                <TrendingUp className="text-green-600" size={20} />
              </div>
              <h3 className="font-semibold text-gray-700">Total App Fee</h3>
            </div>
            <button
              onClick={() => setShowRevenue(!showRevenue)}
              className="text-gray-400 hover:text-gray-600"
            >
              {showRevenue ? <Eye size={18} /> : <EyeOff size={18} />}
            </button>
          </div>
          <p className="text-2xl font-bold text-gray-900">
            {formatCurrency(stats?.revenue?.total_app_fee)}
          </p>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="bg-blue-100 p-3 rounded-lg">
                <DollarSign className="text-blue-600" size={20} />
              </div>
              <h3 className="font-semibold text-gray-700">Total Gateway Fee</h3>
            </div>
          </div>
          <p className="text-2xl font-bold text-gray-900">
            {formatCurrency(stats?.revenue?.total_gateway_fee)}
          </p>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="bg-purple-100 p-3 rounded-lg">
                <ShoppingCart className="text-purple-600" size={20} />
              </div>
              <h3 className="font-semibold text-gray-700">Total Transactions</h3>
            </div>
          </div>
          <p className="text-2xl font-bold text-gray-900">
            {formatCurrency(stats?.revenue?.total_transaction_amount)}
          </p>
        </div>
      </div>

      {/* User Stats */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 mb-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-semibold text-gray-900">User Statistics</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {stats?.users?.map((user, index) => (
            <div key={index} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
              <span className="text-gray-600 capitalize font-medium">{user.role}s</span>
              <span className="text-2xl font-bold text-gray-900">{user.count}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Product Stats */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 mb-6">
        <h3 className="text-xl font-semibold text-gray-900 mb-6">Product Statistics</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {stats?.products?.map((product, index) => (
            <div key={index} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
              <span className="text-gray-600 capitalize font-medium">{product.status}</span>
              <span className="text-2xl font-bold text-gray-900">{product.count}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Transaction Stats */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <h3 className="text-xl font-semibold text-gray-900 mb-6">Transaction Statistics</h3>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {stats?.transactions?.map((trx, index) => (
            <div key={index} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
              <span className="text-gray-600 text-sm capitalize font-medium">{trx.status.toLowerCase()}</span>
              <span className="text-xl font-bold text-gray-900">{trx.count}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
