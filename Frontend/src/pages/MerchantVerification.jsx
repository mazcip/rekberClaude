import { useState, useEffect } from 'react';
import { merchantAPI } from '../services/api';
import { Eye, Check, X, Image as ImageIcon } from 'lucide-react';
import moment from 'moment';

const MerchantVerification = () => {
  const [merchants, setMerchants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedMerchant, setSelectedMerchant] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    loadMerchants();
  }, []);

  const loadMerchants = async () => {
    try {
      const response = await merchantAPI.getPending();
      if (response.success) {
        setMerchants(response.data);
      }
    } catch (error) {
      console.error('Failed to load merchants:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleView = (merchant) => {
    setSelectedMerchant(merchant);
    setShowModal(true);
  };

  const handleVerify = async (action) => {
    if (!selectedMerchant) return;

    const confirmed = window.confirm(
      action === 'approve'
        ? 'Approve this merchant? They will be able to login and start selling.'
        : 'Reject this merchant? Their account will be permanently deleted.'
    );

    if (!confirmed) return;

    setProcessing(true);
    try {
      const response = await merchantAPI.verify({
        user_id: selectedMerchant.user_id,
        action
      });

      if (response.success) {
        alert(response.message);
        setShowModal(false);
        setSelectedMerchant(null);
        loadMerchants(); // Reload list
      }
    } catch (error) {
      alert('Failed to verify merchant: ' + error.message);
    } finally {
      setProcessing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="spinner"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800 mb-2">Merchant Verification</h1>
        <p className="text-gray-600">Review and approve pending merchant registrations</p>
      </div>

      {merchants.length === 0 ? (
        <div className="card text-center py-12">
          <p className="text-gray-500 text-lg">No pending merchants</p>
        </div>
      ) : (
        <div className="card">
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>Shop Name</th>
                  <th>Owner Name</th>
                  <th>Phone</th>
                  <th>Bank Account</th>
                  <th>Registered</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {merchants.map((merchant) => (
                  <tr key={merchant.id}>
                    <td>
                      <div>
                        <p className="font-medium">{merchant.shop_name}</p>
                        <p className="text-sm text-gray-500">@{merchant.username}</p>
                      </div>
                    </td>
                    <td>{merchant.full_name}</td>
                    <td>{merchant.phone_number}</td>
                    <td>
                      <div className="text-sm">
                        <p className="font-medium">{merchant.bank_name}</p>
                        <p className="text-gray-500">{merchant.bank_acc_no}</p>
                        <p className="text-gray-500">{merchant.bank_acc_name}</p>
                      </div>
                    </td>
                    <td className="text-sm text-gray-500">
                      {moment(merchant.created_at).format('DD MMM YYYY HH:mm')}
                    </td>
                    <td>
                      <button
                        onClick={() => handleView(merchant)}
                        className="flex items-center gap-1 px-3 py-1 bg-primary-100 text-primary-700 rounded hover:bg-primary-200 transition-colors"
                      >
                        <Eye size={16} />
                        Review
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Merchant Detail Modal */}
      {showModal && selectedMerchant && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
              <h3 className="text-xl font-semibold">Merchant Verification</h3>
              <button
                onClick={() => setShowModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={24} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6">
              {/* Merchant Info */}
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div>
                  <label className="text-sm font-medium text-gray-600">Shop Name</label>
                  <p className="text-lg font-semibold">{selectedMerchant.shop_name}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600">Username</label>
                  <p className="text-lg">{selectedMerchant.username}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600">Owner Name</label>
                  <p className="text-lg">{selectedMerchant.full_name}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600">Email</label>
                  <p className="text-lg">{selectedMerchant.email || '-'}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600">Phone Number</label>
                  <p className="text-lg">{selectedMerchant.phone_number}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600">Address</label>
                  <p className="text-lg">{selectedMerchant.address}</p>
                </div>
              </div>

              {/* Bank Info */}
              <div className="bg-gray-50 p-4 rounded-lg mb-6">
                <h4 className="font-semibold mb-3">Bank Account Information</h4>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="text-sm text-gray-600">Bank Name</label>
                    <p className="font-medium">{selectedMerchant.bank_name}</p>
                  </div>
                  <div>
                    <label className="text-sm text-gray-600">Account Number</label>
                    <p className="font-medium">{selectedMerchant.bank_acc_no}</p>
                  </div>
                  <div>
                    <label className="text-sm text-gray-600">Account Name</label>
                    <p className="font-medium">{selectedMerchant.bank_acc_name}</p>
                  </div>
                </div>
              </div>

              {/* KYC Documents */}
              <div>
                <h4 className="font-semibold mb-3">KYC Documents</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-600 block mb-2">
                      KTP (ID Card)
                    </label>
                    {selectedMerchant.ktp_image_url ? (
                      <img
                        src={selectedMerchant.ktp_image_url}
                        alt="KTP"
                        className="w-full h-48 object-cover rounded-lg border"
                        onError={(e) => {
                          e.target.src = 'https://via.placeholder.com/400x200?text=Image+Not+Found';
                        }}
                      />
                    ) : (
                      <div className="w-full h-48 bg-gray-100 rounded-lg flex items-center justify-center">
                        <ImageIcon className="text-gray-400" size={48} />
                      </div>
                    )}
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-600 block mb-2">
                      Ijazah (Certificate)
                    </label>
                    {selectedMerchant.ijazah_image_url ? (
                      <img
                        src={selectedMerchant.ijazah_image_url}
                        alt="Ijazah"
                        className="w-full h-48 object-cover rounded-lg border"
                        onError={(e) => {
                          e.target.src = 'https://via.placeholder.com/400x200?text=Image+Not+Found';
                        }}
                      />
                    ) : (
                      <div className="w-full h-48 bg-gray-100 rounded-lg flex items-center justify-center">
                        <ImageIcon className="text-gray-400" size={48} />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="sticky bottom-0 bg-gray-50 px-6 py-4 border-t flex justify-end gap-3">
              <button
                onClick={() => handleVerify('reject')}
                disabled={processing}
                className="btn btn-danger flex items-center gap-2"
              >
                <X size={18} />
                Reject
              </button>
              <button
                onClick={() => handleVerify('approve')}
                disabled={processing}
                className="btn btn-success flex items-center gap-2"
              >
                <Check size={18} />
                Approve
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MerchantVerification;
