import { useState, useEffect } from 'react';
import { dashboardAPI } from '../services/api';
import { Users, Package, DollarSign, Scale, TrendingUp, ShoppingCart } from 'lucide-react';

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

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
      <div className="flex items-center justify-center h-full">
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
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(amount || 0);
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Dashboard</h1>
        <p className="text-gray-600">Overview of your platform</p>
      </div>

      {/* Pending Items Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6 mb-8">
        {statCards.map((card, index) => {
          const Icon = card.icon;
          return (
            <div
              key={index}
              className="card hover:shadow-md transition-shadow cursor-pointer"
              onClick={() => window.location.href = card.link}
            >
              <div className="flex items-center justify-between mb-4">
                <div className={`${card.color} p-3 rounded-lg`}>
                  <Icon className="text-white" size={24} />
                </div>
              </div>
              <h3 className="text-gray-600 text-sm mb-1">{card.title}</h3>
              <p className="text-3xl font-bold text-gray-800">{card.value}</p>
            </div>
          );
        })}
      </div>

      {/* Revenue Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="card">
          <div className="flex items-center gap-3 mb-3">
            <div className="bg-green-100 p-2 rounded-lg">
              <TrendingUp className="text-green-600" size={20} />
            </div>
            <h3 className="font-semibold text-gray-700">Total App Fee</h3>
          </div>
          <p className="text-2xl font-bold text-gray-800">
            {formatCurrency(stats?.revenue?.total_app_fee)}
          </p>
        </div>

        <div className="card">
          <div className="flex items-center gap-3 mb-3">
            <div className="bg-blue-100 p-2 rounded-lg">
              <DollarSign className="text-blue-600" size={20} />
            </div>
            <h3 className="font-semibold text-gray-700">Total Gateway Fee</h3>
          </div>
          <p className="text-2xl font-bold text-gray-800">
            {formatCurrency(stats?.revenue?.total_gateway_fee)}
          </p>
        </div>

        <div className="card">
          <div className="flex items-center gap-3 mb-3">
            <div className="bg-purple-100 p-2 rounded-lg">
              <ShoppingCart className="text-purple-600" size={20} />
            </div>
            <h3 className="font-semibold text-gray-700">Total Transactions</h3>
          </div>
          <p className="text-2xl font-bold text-gray-800">
            {formatCurrency(stats?.revenue?.total_transaction_amount)}
          </p>
        </div>
      </div>

      {/* User Stats */}
      <div className="card">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">User Statistics</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {stats?.users?.map((user, index) => (
            <div key={index} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <span className="text-gray-600 capitalize">{user.role}s</span>
              <span className="text-2xl font-bold text-gray-800">{user.count}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Product Stats */}
      <div className="card mt-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Product Statistics</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {stats?.products?.map((product, index) => (
            <div key={index} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <span className="text-gray-600 capitalize">{product.status}</span>
              <span className="text-2xl font-bold text-gray-800">{product.count}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Transaction Stats */}
      <div className="card mt-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Transaction Statistics</h3>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {stats?.transactions?.map((trx, index) => (
            <div key={index} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <span className="text-gray-600 text-sm capitalize">{trx.status.toLowerCase()}</span>
              <span className="text-xl font-bold text-gray-800">{trx.count}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
