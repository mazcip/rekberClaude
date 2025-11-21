import { useState, useEffect } from 'react';
import { wtbAPI } from '../services/api';
import { Eye, Check, X, Clock, ShoppingBag } from 'lucide-react';
import moment from 'moment';

const WTBModeration = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [filter, setFilter] = useState('pending'); // pending, active, rejected, closed

  useEffect(() => {
    loadRequests();
  }, [filter]);

  const loadRequests = async () => {
    try {
      const response = await wtbAPI.getAll(filter);
      if (response.success) {
        setRequests(response.data);
      }
    } catch (error) {
      console.error('Failed to load WTB requests:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleView = (request) => {
    setSelectedRequest(request);
    setShowModal(true);
  };

  const handleModerate = async (newStatus) => {
    if (!selectedRequest) return;

    const statusText = {
      active: 'approve',
      rejected: 'reject',
      closed: 'close'
    }[newStatus];

    const confirmed = window.confirm(
      `Are you sure you want to ${statusText} this WTB request?`
    );

    if (!confirmed) return;

    setProcessing(true);
    try {
      const response = await wtbAPI.updateStatus(selectedRequest.id, newStatus);
      
      if (response.success) {
        alert(response.message);
        setShowModal(false);
        setSelectedRequest(null);
        loadRequests();
      }
    } catch (error) {
      alert('Failed to moderate WTB request: ' + (error.message || 'Unknown error'));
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

  const getStatusBadge = (status) => {
    const badges = {
      pending: 'bg-yellow-100 text-yellow-800',
      active: 'bg-green-100 text-green-800',
      rejected: 'bg-red-100 text-red-800',
      closed: 'bg-gray-100 text-gray-800'
    };
    return badges[status] || badges.pending;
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
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 mb-2">WTB Requests Moderation</h1>
          <p className="text-gray-600">Manage Want To Buy requests from buyers</p>
        </div>
        
        {/* Filter Tabs */}
        <div className="flex gap-2">
          {['pending', 'active', 'rejected', 'closed'].map((status) => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={`px-4 py-2 rounded-lg capitalize transition-colors ${
                filter === status
                  ? 'bg-primary-600 text-white'
                  : 'bg-white text-gray-600 hover:bg-gray-50'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {requests.length === 0 ? (
        <div className="card text-center py-12">
          <ShoppingBag className="mx-auto mb-4 text-gray-400" size={64} />
          <p className="text-gray-500 text-lg">No {filter} WTB requests</p>
        </div>
      ) : (
        <div className="card">
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Buyer</th>
                  <th>Category</th>
                  <th>Budget Range</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {requests.map((request) => (
                  <tr key={request.id}>
                    <td>
                      <p className="font-medium">{request.title}</p>
                      <p className="text-sm text-gray-500 line-clamp-1">
                        {request.description}
                      </p>
                    </td>
                    <td>
                      <p>{request.buyer_username || request.buyer_email}</p>
                    </td>
                    <td>
                      <span className="text-sm">{request.category_name}</span>
                    </td>
                    <td>
                      <div className="text-sm">
                        <p>{formatCurrency(request.budget_min)}</p>
                        <p className="text-gray-500">to</p>
                        <p>{formatCurrency(request.budget_max)}</p>
                      </div>
                    </td>
                    <td>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusBadge(request.status)}`}>
                        {request.status}
                      </span>
                    </td>
                    <td className="text-sm text-gray-500">
                      {moment(request.created_at).format('DD MMM YYYY')}
                    </td>
                    <td>
                      <button
                        onClick={() => handleView(request)}
                        className="flex items-center gap-1 px-3 py-1 bg-primary-100 text-primary-700 rounded hover:bg-primary-200 transition-colors"
                      >
                        <Eye size={16} />
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {showModal && selectedRequest && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
              <h3 className="text-xl font-semibold">WTB Request Details</h3>
              <button
                onClick={() => setShowModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={24} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6">
              {/* Request Info */}
              <div className="mb-6">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="text-lg font-semibold">{selectedRequest.title}</h4>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusBadge(selectedRequest.status)}`}>
                    {selectedRequest.status}
                  </span>
                </div>
                
                <div className="bg-gray-50 p-4 rounded-lg mb-4">
                  <p className="text-gray-700 whitespace-pre-wrap">{selectedRequest.description}</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-600">Buyer</label>
                    <p className="text-lg">{selectedRequest.buyer_username || selectedRequest.buyer_email}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-600">Category</label>
                    <p className="text-lg">{selectedRequest.category_name}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-600">Minimum Budget</label>
                    <p className="text-lg font-semibold text-green-600">
                      {formatCurrency(selectedRequest.budget_min)}
                    </p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-600">Maximum Budget</label>
                    <p className="text-lg font-semibold text-green-600">
                      {formatCurrency(selectedRequest.budget_max)}
                    </p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-600">Created Date</label>
                    <p className="text-lg">{moment(selectedRequest.created_at).format('DD MMMM YYYY HH:mm')}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-600">Last Updated</label>
                    <p className="text-lg">{moment(selectedRequest.updated_at).format('DD MMMM YYYY HH:mm')}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            {selectedRequest.status === 'pending' && (
              <div className="sticky bottom-0 bg-gray-50 px-6 py-4 border-t flex justify-end gap-3">
                <button
                  onClick={() => handleModerate('rejected')}
                  disabled={processing}
                  className="btn btn-danger flex items-center gap-2"
                >
                  <X size={18} />
                  Reject
                </button>
                <button
                  onClick={() => handleModerate('active')}
                  disabled={processing}
                  className="btn btn-success flex items-center gap-2"
                >
                  <Check size={18} />
                  Approve
                </button>
              </div>
            )}

            {selectedRequest.status === 'active' && (
              <div className="sticky bottom-0 bg-gray-50 px-6 py-4 border-t flex justify-end gap-3">
                <button
                  onClick={() => handleModerate('closed')}
                  disabled={processing}
                  className="btn btn-secondary flex items-center gap-2"
                >
                  <Clock size={18} />
                  Close Request
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default WTBModeration;
