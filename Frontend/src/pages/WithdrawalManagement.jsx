import { useState, useEffect } from 'react';
import { withdrawalAPI } from '../services/api';
import { Eye, Check, X, Upload, DollarSign, AlertCircle } from 'lucide-react';
import moment from 'moment';

const WithdrawalManagement = () => {
  const [withdrawals, setWithdrawals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedWithdrawal, setSelectedWithdrawal] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [proofFile, setProofFile] = useState(null);
  const [proofPreview, setProofPreview] = useState(null);

  useEffect(() => {
    loadWithdrawals();
  }, []);

  const loadWithdrawals = async () => {
    try {
      const response = await withdrawalAPI.getPending();
      if (response.success) {
        setWithdrawals(response.data);
      }
    } catch (error) {
      console.error('Failed to load withdrawals:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleView = (withdrawal) => {
    setSelectedWithdrawal(withdrawal);
    setShowModal(true);
    setProofFile(null);
    setProofPreview(null);
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) { // 5MB limit
        alert('File size must be less than 5MB');
        return;
      }
      
      if (!file.type.startsWith('image/')) {
        alert('Only image files are allowed');
        return;
      }

      setProofFile(file);
      
      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setProofPreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleApprove = async () => {
    if (!selectedWithdrawal) return;

    if (!proofFile) {
      alert('Please upload proof of transfer image');
      return;
    }

    const confirmed = window.confirm(
      `Approve withdrawal of ${formatCurrency(selectedWithdrawal.amount)}?\n\n` +
      `This will deduct ${formatCurrency(parseFloat(selectedWithdrawal.amount) + parseFloat(selectedWithdrawal.fee_deducted))} from merchant balance.`
    );

    if (!confirmed) return;

    setProcessing(true);
    try {
      const formData = new FormData();
      formData.append('withdrawalId', selectedWithdrawal.id);
      formData.append('action', 'approve');
      formData.append('proof_image', proofFile);

      const response = await withdrawalAPI.approve(formData);
      
      if (response.success) {
        alert(response.message);
        setShowModal(false);
        setSelectedWithdrawal(null);
        setProofFile(null);
        setProofPreview(null);
        loadWithdrawals();
      }
    } catch (error) {
      alert('Failed to approve withdrawal: ' + (error.message || 'Unknown error'));
    } finally {
      setProcessing(false);
    }
  };

  const handleReject = async () => {
    if (!selectedWithdrawal) return;

    const reason = prompt('Reason for rejection (optional):');
    
    const confirmed = window.confirm(
      `Reject this withdrawal request?\n\n` +
      `Merchant will need to request again.`
    );

    if (!confirmed) return;

    setProcessing(true);
    try {
      const response = await withdrawalAPI.approve({
        withdrawalId: selectedWithdrawal.id,
        action: 'reject',
        reason
      });
      
      if (response.success) {
        alert(response.message);
        setShowModal(false);
        setSelectedWithdrawal(null);
        loadWithdrawals();
      }
    } catch (error) {
      alert('Failed to reject withdrawal: ' + (error.message || 'Unknown error'));
    } finally {
      setProcessing(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(amount);
  };

  const calculateTotalDeduction = (amount, fee) => {
    return parseFloat(amount) + parseFloat(fee);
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
        <h1 className="text-2xl font-bold text-gray-800 mb-2">Withdrawal Management</h1>
        <p className="text-gray-600">Process merchant withdrawal requests</p>
      </div>

      {withdrawals.length === 0 ? (
        <div className="card text-center py-12">
          <DollarSign className="mx-auto mb-4 text-gray-400" size={64} />
          <p className="text-gray-500 text-lg">No pending withdrawals</p>
        </div>
      ) : (
        <div className="card">
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>Merchant</th>
                  <th>Bank Account</th>
                  <th>Amount</th>
                  <th>Transfer Fee</th>
                  <th>Total Deduction</th>
                  <th>Current Balance</th>
                  <th>Requested</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {withdrawals.map((withdrawal) => (
                  <tr key={withdrawal.id}>
                    <td>
                      <p className="font-medium">{withdrawal.shop_name}</p>
                    </td>
                    <td>
                      <div className="text-sm">
                        <p className="font-medium">{withdrawal.bank_name}</p>
                        <p className="text-gray-500">{withdrawal.bank_acc_no}</p>
                        <p className="text-gray-500">{withdrawal.bank_acc_name}</p>
                      </div>
                    </td>
                    <td className="font-semibold text-green-600">
                      {formatCurrency(withdrawal.amount)}
                    </td>
                    <td className="text-sm text-red-600">
                      {withdrawal.fee_deducted > 0 
                        ? `-${formatCurrency(withdrawal.fee_deducted)}`
                        : 'Free'
                      }
                    </td>
                    <td className="font-semibold">
                      {formatCurrency(calculateTotalDeduction(withdrawal.amount, withdrawal.fee_deducted))}
                    </td>
                    <td className="text-sm">
                      {formatCurrency(withdrawal.current_balance)}
                    </td>
                    <td className="text-sm text-gray-500">
                      {moment(withdrawal.created_at).format('DD MMM YYYY HH:mm')}
                    </td>
                    <td>
                      <button
                        onClick={() => handleView(withdrawal)}
                        className="flex items-center gap-1 px-3 py-1 bg-primary-100 text-primary-700 rounded hover:bg-primary-200 transition-colors"
                      >
                        <Eye size={16} />
                        Process
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Process Withdrawal Modal */}
      {showModal && selectedWithdrawal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
              <h3 className="text-xl font-semibold">Process Withdrawal</h3>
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
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                <h4 className="font-semibold text-blue-900 mb-3">Merchant Information</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm text-blue-700">Shop Name</label>
                    <p className="font-medium">{selectedWithdrawal.shop_name}</p>
                  </div>
                  <div>
                    <label className="text-sm text-blue-700">Current Balance</label>
                    <p className="font-medium">{formatCurrency(selectedWithdrawal.current_balance)}</p>
                  </div>
                </div>
              </div>

              {/* Bank Account Info */}
              <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
                <h4 className="font-semibold text-green-900 mb-3">Bank Account Details</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm text-green-700">Bank Name</label>
                    <p className="font-medium text-lg">{selectedWithdrawal.bank_name}</p>
                  </div>
                  <div>
                    <label className="text-sm text-green-700">Account Number</label>
                    <p className="font-medium text-lg">{selectedWithdrawal.bank_acc_no}</p>
                  </div>
                  <div className="col-span-2">
                    <label className="text-sm text-green-700">Account Name</label>
                    <p className="font-medium text-lg">{selectedWithdrawal.bank_acc_name}</p>
                  </div>
                </div>
              </div>

              {/* Financial Details */}
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
                <h4 className="font-semibold text-yellow-900 mb-3">Financial Calculation</h4>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-700">Withdrawal Amount</span>
                    <span className="font-semibold text-lg text-green-600">
                      {formatCurrency(selectedWithdrawal.amount)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-700">Transfer Fee (Interbank)</span>
                    <span className="font-semibold text-red-600">
                      {selectedWithdrawal.fee_deducted > 0 
                        ? `-${formatCurrency(selectedWithdrawal.fee_deducted)}`
                        : 'Free (Same Bank)'
                      }
                    </span>
                  </div>
                  <div className="border-t pt-3 flex justify-between items-center">
                    <span className="font-semibold">Total to Deduct from Balance</span>
                    <span className="font-bold text-xl text-primary-600">
                      {formatCurrency(calculateTotalDeduction(selectedWithdrawal.amount, selectedWithdrawal.fee_deducted))}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-700">Remaining Balance</span>
                    <span className="font-semibold">
                      {formatCurrency(
                        selectedWithdrawal.current_balance - 
                        calculateTotalDeduction(selectedWithdrawal.amount, selectedWithdrawal.fee_deducted)
                      )}
                    </span>
                  </div>
                </div>
              </div>

              {/* Upload Proof */}
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 mb-6">
                <h4 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                  <Upload size={20} />
                  Upload Proof of Transfer
                </h4>
                
                <div className="mb-3">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                    id="proof-upload"
                  />
                  <label
                    htmlFor="proof-upload"
                    className="flex items-center justify-center gap-2 px-4 py-3 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-primary-500 hover:bg-primary-50 transition-colors"
                  >
                    <Upload size={20} />
                    <span>Click to upload proof image (Max 5MB)</span>
                  </label>
                </div>

                {proofPreview && (
                  <div className="mt-3">
                    <p className="text-sm text-gray-600 mb-2">Preview:</p>
                    <img
                      src={proofPreview}
                      alt="Proof preview"
                      className="w-full max-h-64 object-contain rounded-lg border"
                    />
                    <button
                      onClick={() => {
                        setProofFile(null);
                        setProofPreview(null);
                      }}
                      className="mt-2 text-sm text-red-600 hover:text-red-700"
                    >
                      Remove image
                    </button>
                  </div>
                )}

                {!proofFile && (
                  <div className="flex items-start gap-2 mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded">
                    <AlertCircle size={20} className="text-yellow-600 flex-shrink-0 mt-0.5" />
                    <div className="text-sm text-yellow-800">
                      <p className="font-medium mb-1">Important:</p>
                      <ul className="list-disc list-inside space-y-1">
                        <li>Upload proof before approving</li>
                        <li>Image should clearly show transfer details</li>
                        <li>Include timestamp and amount</li>
                      </ul>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="sticky bottom-0 bg-gray-50 px-6 py-4 border-t flex justify-end gap-3">
              <button
                onClick={handleReject}
                disabled={processing}
                className="btn btn-danger flex items-center gap-2"
              >
                <X size={18} />
                Reject
              </button>
              <button
                onClick={handleApprove}
                disabled={processing || !proofFile}
                className="btn btn-success flex items-center gap-2"
              >
                <Check size={18} />
                {processing ? 'Processing...' : 'Approve & Transfer'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default WithdrawalManagement;
