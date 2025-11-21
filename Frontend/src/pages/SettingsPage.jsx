import { useState, useEffect } from 'react';
import { Settings as SettingsIcon, Save, DollarSign, Award, CreditCard, Trash2 } from 'lucide-react';
import { settingsAPI } from '../services/api';

const SettingsPage = () => {
  const [settings, setSettings] = useState({
    admin_bank_list: [],
    interbank_fee: '0',
    admin_fee_default: '0',
    buyer_tier_silver_discount: '0',
    buyer_tier_gold_discount: '0',
    buyer_tier_platinum_discount: '0',
    merchant_tier_threshold_silver: '0',
    merchant_tier_threshold_gold: '0',
    merchant_tier_threshold_platinum: '0'
  });

  const [loading, setLoading] = useState(false);
  const [newBank, setNewBank] = useState('');

  // Format currency function
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(amount || 0);
  };

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        setLoading(true);
        const response = await settingsAPI.get();
        if (response.success) {
          // Parse bank list if it's a JSON string
          let bankList = [];
          if (typeof response.data.admin_bank_list === 'string') {
            try {
              bankList = JSON.parse(response.data.admin_bank_list);
            } catch (e) {
              console.error('Error parsing bank list:', e);
              bankList = [];
            }
          } else {
            bankList = response.data.admin_bank_list || [];
          }
          
          setSettings(prev => ({
            ...prev,
            ...response.data,
            admin_bank_list: bankList
          }));
        }
      } catch (error) {
        alert('Failed to fetch settings: ' + error.message);
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, []);

  const handleChange = (key, value) => {
    setSettings(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const handleAddBank = () => {
    if (newBank.trim() && !settings.admin_bank_list.includes(newBank.trim())) {
      setSettings(prev => ({
        ...prev,
        admin_bank_list: [...prev.admin_bank_list, newBank.trim()]
      }));
      setNewBank('');
    }
  };

  const handleRemoveBank = (bankToRemove) => {
    setSettings(prev => ({
      ...prev,
      admin_bank_list: prev.admin_bank_list.filter(bank => bank !== bankToRemove)
    }));
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      const response = await settingsAPI.update(settings);
      if (response.success) {
        alert('Settings updated successfully!');
      } else {
        alert('Failed to update settings: ' + response.message);
      }
    } catch (error) {
      alert('Failed to update settings: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-[calc(100vh-12rem)] bg-gray-50">
      <div className="mb-5 p-6 bg-white rounded-2xl shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-primary-100 rounded-lg">
            <SettingsIcon className="text-primary-600" size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-800 mb-1">Platform Settings</h1>
            <p className="text-gray-600">Configure platform fees, tiers, and bank settings</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5">
        {/* Fees Configuration */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex items-center gap-3 mb-6 pb-4 border-b">
            <DollarSign className="text-green-600" size={24} />
            <h2 className="text-xl font-semibold text-gray-800">Fees Configuration</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">
                Default Admin Fee
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="number"
                  value={settings.admin_fee_default}
                  onChange={(e) => handleChange('admin_fee_default', e.target.value)}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-400 transition-all duration-200 shadow-sm hover:shadow-md bg-white"
                />
                <span className="text-sm text-gray-600 min-w-[120px]">
                  ({formatCurrency(parseFloat(settings.admin_fee_default) || 0)})
                </span>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">
                Interbank Transfer Fee
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="number"
                  value={settings.interbank_fee}
                  onChange={(e) => handleChange('interbank_fee', e.target.value)}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-400 transition-all duration-200 shadow-sm hover:shadow-md bg-white"
                />
                <span className="text-sm text-gray-600 min-w-[120px]">
                  ({formatCurrency(parseFloat(settings.interbank_fee) || 0)})
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Buyer Tier Discounts */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex items-center gap-3 mb-6 pb-4 border-b">
            <Award className="text-purple-600" size={24} />
            <h2 className="text-xl font-semibold text-gray-800">Buyer Tier Discounts</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">
                Silver Tier Discount
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="number"
                  value={settings.buyer_tier_silver_discount}
                  onChange={(e) => handleChange('buyer_tier_silver_discount', e.target.value)}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-400 transition-all duration-200 shadow-sm hover:shadow-md bg-white"
                />
                <span className="text-sm text-gray-600 min-w-[120px]">
                  ({formatCurrency(parseFloat(settings.buyer_tier_silver_discount) || 0)})
                </span>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">
                Gold Tier Discount
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="number"
                  value={settings.buyer_tier_gold_discount}
                  onChange={(e) => handleChange('buyer_tier_gold_discount', e.target.value)}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-400 transition-all duration-200 shadow-sm hover:shadow-md bg-white"
                />
                <span className="text-sm text-gray-600 min-w-[120px]">
                  ({formatCurrency(parseFloat(settings.buyer_tier_gold_discount) || 0)})
                </span>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">
                Platinum Tier Discount
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="number"
                  value={settings.buyer_tier_platinum_discount}
                  onChange={(e) => handleChange('buyer_tier_platinum_discount', e.target.value)}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-400 transition-all duration-200 shadow-sm hover:shadow-md bg-white"
                />
                <span className="text-sm text-gray-600 min-w-[120px]">
                  ({formatCurrency(parseFloat(settings.buyer_tier_platinum_discount) || 0)})
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Merchant Tier Thresholds */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex items-center gap-3 mb-6 pb-4 border-b">
            <Award className="text-orange-600" size={24} />
            <h2 className="text-xl font-semibold text-gray-800">Merchant Tier Thresholds</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">
                Silver Tier Threshold
              </label>
              <input
                type="number"
                value={settings.merchant_tier_threshold_silver}
                onChange={(e) => handleChange('merchant_tier_threshold_silver', e.target.value)}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-400 transition-all duration-200 shadow-sm hover:shadow-md bg-white"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">
                Gold Tier Threshold
              </label>
              <input
                type="number"
                value={settings.merchant_tier_threshold_gold}
                onChange={(e) => handleChange('merchant_tier_threshold_gold', e.target.value)}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-400 transition-all duration-200 shadow-sm hover:shadow-md bg-white"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">
                Platinum Tier Threshold
              </label>
              <input
                type="number"
                value={settings.merchant_tier_threshold_platinum}
                onChange={(e) => handleChange('merchant_tier_threshold_platinum', e.target.value)}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-400 transition-all duration-200 shadow-sm hover:shadow-md bg-white"
              />
            </div>
          </div>
        </div>

        {/* Admin Bank List */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex items-center gap-3 mb-6 pb-4 border-b">
            <CreditCard className="text-blue-600" size={24} />
            <h2 className="text-xl font-semibold text-gray-800">Admin Bank List</h2>
          </div>

          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Add New Bank
            </label>
            <div className="flex gap-3">
              <input
                type="text"
                value={newBank}
                onChange={(e) => setNewBank(e.target.value)}
                placeholder="Enter bank name (e.g., BCA, MANDIRI)"
                onKeyPress={(e) => e.key === 'Enter' && handleAddBank()}
                className="flex-1 px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-400 transition-all duration-200 shadow-sm hover:shadow-md bg-white"
              />
              <button
                onClick={handleAddBank}
                className="px-6 py-3 bg-primary-600 text-white rounded-xl hover:bg-primary-700 transition-colors duration-200 shadow-md hover:shadow-lg font-medium"
              >
                Add Bank
              </button>
            </div>
          </div>

          {settings.admin_bank_list.length > 0 && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">
                Current Banks
              </label>
              <div className="flex flex-wrap gap-2">
                {settings.admin_bank_list.map((bank, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-2 bg-primary-100 text-primary-800 px-4 py-2 rounded-lg font-medium"
                  >
                    <span>{bank}</span>
                    <button
                      onClick={() => handleRemoveBank(bank)}
                      className="text-primary-600 hover:text-primary-800 p-1 rounded-full hover:bg-primary-200 transition-colors"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Save Button */}
        <div className="bg-gray-50 rounded-xl p-6">
          <button
            onClick={handleSave}
            disabled={loading}
            className="w-full px-6 py-4 bg-gradient-to-r from-primary-600 to-primary-700 text-white rounded-xl hover:from-primary-700 hover:to-primary-800 transition-all duration-200 shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3 text-lg font-medium"
          >
            {loading ? (
              <>
                <div className="w-5 h-5 border-t-2 border-white border-solid rounded-full animate-spin"></div>
                Saving...
              </>
            ) : (
              <>
                <Save size={20} />
                Save All Settings
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;