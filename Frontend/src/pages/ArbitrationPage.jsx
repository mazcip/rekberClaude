import { useState, useEffect, useRef } from 'react';
import { arbitrationAPI, chatAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Send, Image as ImageIcon, Scale, DollarSign, Package, User, RefreshCw, Phone, MessageCircle, Search, Filter, Tag, Bell, Calendar, Clock, AlertTriangle, CheckCircle, XCircle } from 'lucide-react';
import moment from 'moment';
import io from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:3000';

const ArbitrationPage = () => {
  const { user } = useAuth();
  const [disputes, setDisputes] = useState([]);
  const [filteredDisputes, setFilteredDisputes] = useState([]);
  const [selectedDispute, setSelectedDispute] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [resolving, setResolving] = useState(false);
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [isTyping, setIsTyping] = useState({});
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateRange, setDateRange] = useState({ start: '', end: '' });
  const [resolutionHistory, setResolutionHistory] = useState([]);
  const [showResolutionHistory, setShowResolutionHistory] = useState(false);
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const typingTimeout = useRef({});

  useEffect(() => {
    loadDisputes();

    // Setup socket connection
    const newSocket = io(SOCKET_URL, {
      auth: {
        token: localStorage.getItem('token')
      },
      transports: ['websocket', 'polling']
    });
    
    setSocket(newSocket);

    newSocket.on('connect', () => {
      console.log('Connected to socket server');
      setIsConnected(true);
    });

    newSocket.on('disconnect', () => {
      console.log('Disconnected from socket server');
      setIsConnected(false);
    });

    // Listen for typing indicators
    newSocket.on('userTyping', (data) => {
      setIsTyping(prev => ({
        ...prev,
        [data.username]: true
      }));
      
      // Clear typing indicator after 1.5 seconds of inactivity
      if (typingTimeout.current[data.username]) {
        clearTimeout(typingTimeout.current[data.username]);
      }
      
      typingTimeout.current[data.username] = setTimeout(() => {
        setIsTyping(prev => ({
          ...prev,
          [data.username]: false
        }));
      }, 1500);
    });

    newSocket.on('userStoppedTyping', (data) => {
      setIsTyping(prev => ({
        ...prev,
        [data.username]: false
      }));
    });

    return () => {
      if (newSocket) {
        newSocket.disconnect();
        // Clear any remaining timeouts
        Object.values(typingTimeout.current).forEach(timeout => clearTimeout(timeout));
      }
    };
  }, []);

  // Filter disputes based on search and filters
  useEffect(() => {
    let filtered = disputes;

    // Search filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(dispute => 
        dispute.invoice_number.toLowerCase().includes(term) ||
        dispute.product_name.toLowerCase().includes(term) ||
        dispute.shop_name.toLowerCase().includes(term) ||
        dispute.buyer_email.toLowerCase().includes(term)
      );
    }

    // Date range filter
    if (dateRange.start && dateRange.end) {
      filtered = filtered.filter(dispute => {
        const disputeDate = new Date(dispute.created_at);
        const startDate = new Date(dateRange.start);
        const endDate = new Date(dateRange.end);
        return disputeDate >= startDate && disputeDate <= endDate;
      });
    }

    setFilteredDisputes(filtered);
  }, [disputes, searchTerm, dateRange]);

  useEffect(() => {
    if (socket && selectedDispute) {
      // Join arbitrase room
      socket.emit('joinRoom', {
        roomId: selectedDispute.id,
        roomType: 'arbitrase',
        userId: user.id
      });

      // Listen for new messages
      socket.on('newMessage', (message) => {
        setMessages(prev => [...prev, message]);
        scrollToBottom();
      });

      // Load chat messages
      loadChatMessages(selectedDispute.id);

      return () => {
        socket.emit('leaveRoom', {
          roomId: selectedDispute.id,
          roomType: 'arbitrase'
        });
        socket.off('newMessage');
      };
    }
  }, [socket, selectedDispute, user]);

  const loadDisputes = async () => {
    try {
      setLoading(true);
      const response = await arbitrationAPI.getActive();
      if (response.success) {
        setDisputes(response.data);
      }
    } catch (error) {
      console.error('Failed to load disputes:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadResolutionHistory = async (transactionId) => {
    try {
      const response = await arbitrationAPI.getTransactionLogs(transactionId);
      if (response.success) {
        setResolutionHistory(response.data);
        setShowResolutionHistory(true);
      }
    } catch (error) {
      console.error('Failed to load resolution history:', error);
      alert('Failed to load resolution history');
    }
  };

  const loadChatMessages = async (transactionId) => {
    try {
      const response = await chatAPI.getMessages(transactionId, {
        room_type: 'arbitrase',
        limit: 100
      });
      if (response.success) {
        setMessages(response.data);
        scrollToBottom();
      }
    } catch (error) {
      console.error('Failed to load messages:', error);
    }
  };

  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedDispute || !socket) return;

    setSending(true);
    try {
      const messageData = {
        roomId: selectedDispute.id,
        roomType: 'arbitrase',
        senderId: user.id,
        message: newMessage.trim(),
        messageType: 'text'
      };

      socket.emit('sendMessage', messageData);
      setNewMessage('');
    } catch (error) {
      console.error('Failed to send message:', error);
    } finally {
      setSending(false);
    }
  };

  const handleNewMessageChange = (e) => {
    setNewMessage(e.target.value);
    
    // Notify others that user is typing
    if (socket && selectedDispute) {
      socket.emit('typing', {
        roomId: selectedDispute.id,
        roomType: 'arbitrase',
        userId: user.id,
        username: user.username
      });
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file || !selectedDispute || !socket) return;

    if (file.size > 5 * 1024 * 1024) {
      alert('File size must be less than 5MB');
      return;
    }

    try {
      const formData = new FormData();
      formData.append('chat_image', file);

      const response = await chatAPI.uploadFile(formData);

      if (response.success) {
        const messageData = {
          roomId: selectedDispute.id,
          roomType: 'arbitrase',
          senderId: user.id,
          message: 'Sent an image',
          messageType: 'image',
          attachmentUrl: response.data.url
        };

        socket.emit('sendMessage', messageData);
      }
    } catch (error) {
      console.error('Failed to upload image:', error);
      alert('Failed to upload image');
    }
  };

  const handleResolve = async (verdict, reason) => {
    if (!selectedDispute) return;

    const verdictText = verdict === 'refund' ? 'refund to buyer' : 'release to merchant';
    const confirmed = window.confirm(
      `Are you sure you want to ${verdictText}?\n\nReason: ${reason || 'No reason provided'}`
    );

    if (!confirmed) return;

    setResolving(true);
    try {
      const response = await arbitrationAPI.resolve({
        transactionId: selectedDispute.id,
        verdict,
        reason
      });

      if (response.success) {
        alert(response.message);
        setSelectedDispute(null);
        setMessages([]);
        loadDisputes();
      }
    } catch (error) {
      alert('Failed to resolve dispute: ' + (error.message || 'Unknown error'));
    } finally {
      setResolving(false);
    }
  };

  const promptResolve = (verdict) => {
    const reason = prompt(
      `Enter reason for ${verdict === 'refund' ? 'refunding to buyer' : 'releasing to merchant'}:`
    );
    if (reason !== null) {
      handleResolve(verdict, reason);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(amount);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="spinner"></div>
      </div>
    );
  }

  return (
    <>
      <div className="h-[calc(100vh-12rem)] bg-gray-50">
        <div className="mb-5 p-6 bg-white rounded-2xl shadow-sm">
          <h1 className="text-2xl font-bold text-gray-800 mb-1">Arbitration & Dispute Resolution</h1>
          <p className="text-gray-600">Resolve disputes between buyers and merchants</p>
        </div>

        <div className="grid grid-cols-12 gap-5 h-full">
          {/* Dispute List */}
          <div className="col-span-4 overflow-y-auto rounded-xl shadow-sm bg-white p-4">
            <div className="mb-4 pb-3 border-b">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-gray-800">Active Disputes ({disputes.length})</h3>
                <button
                  onClick={loadDisputes}
                  className="p-2 hover:bg-gray-100 rounded-full transition-all duration-200 hover:scale-105 bg-gray-50 border border-gray-200 shadow-sm"
                  title="Refresh"
                >
                  <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
                </button>
              </div>

              {/* Search and Filters */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Search Input */}
                <div className="relative">
                  <div className="absolute left-3 top-1/2 transform -translate-y-1/2">
                    <Search className="text-gray-400" size={18} />
                  </div>
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search disputes..."
                    className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-400 transition-all duration-200 shadow-sm hover:shadow-md bg-white"
                  />
                </div>

                {/* Date Pickers */}
                <div className="flex gap-3">
                  <div className="relative flex-1">
                    <input
                      type="date"
                      value={dateRange.start}
                      onChange={(e) => setDateRange({...dateRange, start: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-400 transition-all duration-200 shadow-sm hover:shadow-md bg-white appearance-none"
                    />
                  </div>
                  <div className="relative flex-1">
                    <input
                      type="date"
                      value={dateRange.end}
                      onChange={(e) => setDateRange({...dateRange, end: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-400 transition-all duration-200 shadow-sm hover:shadow-md bg-white appearance-none"
                    />
                  </div>
                </div>

                {/* Status Dropdown */}
                <div className="relative">
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-400 transition-all duration-200 shadow-sm hover:shadow-md bg-white appearance-none cursor-pointer pr-10"
                  >
                    <option value="all">All Status</option>
                    <option value="DISPUTE">Dispute</option>
                    <option value="COMPLETED">Resolved</option>
                  </select>
                  <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none">
                    <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                </div>
              </div>
            </div>

            {filteredDisputes.length === 0 ? (
              <div className="text-center py-12">
                <Scale className="mx-auto mb-3 text-gray-400" size={48} />
                <p className="text-gray-500">No active disputes found</p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredDisputes.map((dispute) => (
                  <div
                    key={dispute.id}
                    onClick={() => setSelectedDispute(dispute)}
                    className={`p-5 rounded-xl border cursor-pointer transition-all duration-200 hover:shadow-md hover:border-primary-300 ${
                      selectedDispute?.id === dispute.id
                        ? 'border-primary-400 bg-gradient-to-r from-primary-50 to-white shadow-md'
                        : 'border-gray-200 bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <p className="font-semibold text-gray-800">{dispute.invoice_number}</p>
                      <span className={`text-xs px-3 py-1 rounded-full font-medium ${
                        dispute.status === 'DISPUTE'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-green-100 text-green-800'
                      }`}>
                        {dispute.status}
                      </span>
                    </div>
                    <p className="text-gray-700 mb-3">
                      {dispute.product_name}
                    </p>
                    <div className="flex items-center justify-between text-sm text-gray-600 mb-3">
                      <span className="font-medium">{dispute.shop_name}</span>
                      <span className="font-semibold text-gray-800">{formatCurrency(dispute.total_amount)}</span>
                    </div>
                    <div className="pt-2 border-t border-gray-100 flex justify-between">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          loadResolutionHistory(dispute.id);
                        }}
                        className="text-sm text-primary-600 hover:text-primary-800 font-medium flex items-center gap-1 p-2 rounded-lg hover:bg-primary-50 transition-colors"
                      >
                        <Calendar size={14} /> History
                      </button>
                      <span className="text-xs text-gray-500">
                        {moment(dispute.created_at).format('MMM DD, YYYY')}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Chat & Details */}
          <div className="col-span-8 bg-white rounded-xl shadow-sm p-4 flex flex-col h-full">
            {!selectedDispute ? (
              <div className="flex-1 flex items-center justify-center">
                <div className="text-center">
                  <Scale className="mx-auto mb-4 text-gray-300" size={64} />
                  <p className="text-gray-500 text-lg">Select a dispute to start arbitration</p>
                </div>
              </div>
            ) : (
              <>
                {/* Dispute Header */}
                <div className="pb-4 border-b mb-4">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-lg font-semibold text-gray-800">{selectedDispute.invoice_number}</h3>
                    <div className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`}></span>
                      <span className="text-xs bg-red-100 text-red-800 px-3 py-1.5 rounded-full font-medium">
                        DISPUTE
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4 text-sm">
                    <div className="bg-gray-50 p-3 rounded-lg border border-gray-100">
                      <div className="flex items-center gap-2 text-gray-600 mb-1">
                        <User size={16} className="text-primary-500"/>
                        <span className="font-medium">Buyer</span>
                      </div>
                      <p className="font-medium text-gray-800 truncate">{selectedDispute.buyer_email}</p>
                    </div>
                    <div className="bg-gray-50 p-3 rounded-lg border border-gray-100">
                      <div className="flex items-center gap-2 text-gray-600 mb-1">
                        <Package size={16} className="text-primary-500"/>
                        <span className="font-medium">Merchant</span>
                      </div>
                      <p className="font-medium text-gray-800">{selectedDispute.shop_name}</p>
                    </div>
                    <div className="bg-gray-50 p-3 rounded-lg border border-gray-100">
                      <div className="flex items-center gap-2 text-gray-600 mb-1">
                        <DollarSign size={16} className="text-primary-500"/>
                        <span className="font-medium">Amount</span>
                      </div>
                      <p className="font-medium text-green-600">
                        {formatCurrency(selectedDispute.total_amount)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Chat Messages */}
                <div className="flex-1 overflow-y-auto mb-4 space-y-3 bg-white p-4 rounded-xl border border-gray-100">
                  {/* Typing indicators */}
                  {Object.entries(isTyping).map(([username, isTyping]) =>
                    isTyping && (
                      <div key={username} className="flex justify-start">
                        <div className="max-w-[70%]">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-xs font-medium text-gray-600">
                              {username}
                            </span>
                            <span className="text-xs text-gray-400">
                              is typing...
                            </span>
                          </div>
                          <div className="flex items-center gap-1 p-3 rounded-lg bg-gray-50 border border-gray-200">
                            <div className="w-2 h-2 bg-primary-500 rounded-full animate-bounce"></div>
                            <div className="w-2 h-2 bg-primary-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                            <div className="w-2 h-2 bg-primary-500 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
                          </div>
                        </div>
                      </div>
                    )
                  )}

                  {messages.map((msg) => {
                    const isAdmin = msg.role === 'admin';
                    const isBuyer = msg.role === 'buyer';
                    const isMerchant = msg.role === 'merchant';
                    const isSender = msg.sender_id === user.id;

                    return (
                      <div
                        key={msg.id}
                        className={`flex ${isSender ? 'justify-end' : 'justify-start'}`}
                      >
                        <div className={`max-w-[70%] ${isSender ? 'order-2' : 'order-1'}`}>
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-xs font-medium text-gray-600">
                              {msg.username}
                            </span>
                            {isAdmin && (
                              <span className="text-xs bg-primary-100 text-primary-700 px-2.5 py-0.5 rounded-full">
                                Admin
                              </span>
                            )}
                            {isBuyer && (
                              <span className="text-xs bg-blue-100 text-blue-700 px-2.5 py-0.5 rounded-full">
                                Buyer
                              </span>
                            )}
                            {isMerchant && (
                              <span className="text-xs bg-green-100 text-green-700 px-2.5 py-0.5 rounded-full">
                                Merchant
                              </span>
                            )}
                            <span className="text-xs text-gray-400 ml-auto">
                              {moment(msg.created_at).format('HH:mm')}
                            </span>
                          </div>

                          {msg.message_type === 'image' ? (
                            <div className="bg-white p-2 rounded-xl border border-gray-200 shadow-sm">
                              <img
                                src={msg.attachment_url}
                                alt="Chat attachment"
                                className="max-w-full rounded-lg"
                              />
                              {msg.message !== 'Sent an image' && (
                                <p className="mt-2 text-sm text-gray-700">{msg.message}</p>
                              )}
                            </div>
                          ) : (
                            <div
                              className={`p-3 rounded-xl ${
                                isSender
                                  ? 'bg-gradient-to-r from-primary-600 to-primary-700 text-white'
                                  : 'bg-gray-50 text-gray-800 border border-gray-200'
                              }`}
                            >
                              <p className="text-sm whitespace-pre-wrap">{msg.message}</p>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>

                {/* Chat Input */}
                <div className="border-t pt-4 bg-white">
                  <form onSubmit={handleSendMessage} className="flex gap-2 mb-3">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="p-2 hover:bg-gray-100 rounded-xl transition-colors border border-gray-200 shadow-sm"
                      title="Upload image"
                    >
                      <ImageIcon size={20} className="text-gray-600" />
                    </button>
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleImageUpload}
                      accept="image/*"
                      className="hidden"
                    />
                    <input
                      type="text"
                      value={newMessage}
                      onChange={handleNewMessageChange}
                      placeholder="Type your message..."
                      className="flex-1 px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-400 transition-all duration-200 shadow-sm bg-white"
                    />
                    <button
                      type="submit"
                      disabled={sending || !newMessage.trim()}
                      className="px-4 py-3 bg-gradient-to-r from-primary-600 to-primary-700 text-white rounded-xl hover:from-primary-700 hover:to-primary-800 transition-all duration-200 shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 font-medium"
                    >
                      {sending ? (
                        <div className="w-4 h-4 border-t-2 border-white border-solid rounded-full animate-spin"></div>
                      ) : (
                        <Send size={18} />
                      )}
                      Send
                    </button>
                  </form>

                  {/* Resolution Buttons */}
                  <div className="flex gap-3">
                    <button
                      onClick={() => promptResolve('refund')}
                      disabled={resolving}
                      className="flex-1 px-4 py-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white hover:from-blue-600 hover:to-blue-700 rounded-xl transition-all duration-200 shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 font-medium"
                    >
                      {resolving ? (
                        <div className="w-4 h-4 border-t-2 border-white border-solid rounded-full animate-spin"></div>
                      ) : (
                        <>
                          <Phone size={16} />
                          Refund to Buyer
                        </>
                      )}
                    </button>
                    <button
                      onClick={() => promptResolve('release')}
                      disabled={resolving}
                      className="flex-1 px-4 py-3 bg-gradient-to-r from-green-500 to-green-600 text-white hover:from-green-600 hover:to-green-700 rounded-xl transition-all duration-200 shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 font-medium"
                    >
                      {resolving ? (
                        <div className="w-4 h-4 border-t-2 border-white border-solid rounded-full animate-spin mx-auto"></div>
                      ) : (
                        <>
                          <MessageCircle size={16} />
                          Release to Merchant
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Modal for Resolution History */}
      {showResolutionHistory && (
        <div className="fixed inset-0 bg-black bg-opacity-50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[80vh] overflow-hidden shadow-2xl">
            <div className="p-6 bg-gradient-to-r from-primary-50 to-white border-b">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-gray-800">Transaction Resolution History</h2>
                <button
                  onClick={() => setShowResolutionHistory(false)}
                  className="text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-full p-2 transition-all"
                >
                  <XCircle size={24} />
                </button>
              </div>
            </div>

            <div className="p-6 overflow-y-auto max-h-[calc(80vh-8rem)]">
              <div className="space-y-5">
                {resolutionHistory.map((log, index) => (
                  <div key={log.id} className="relative pl-8 pb-6 last:pb-0">
                    {/* Timeline dot */}
                    <div className="absolute left-0 top-2 w-6 h-6 rounded-full bg-primary-500 flex items-center justify-center z-10">
                      <div className="w-2 h-2 bg-white rounded-full"></div>
                    </div>

                    {/* Timeline connector */}
                    {index !== resolutionHistory.length - 1 && (
                      <div className="absolute left-3 top-8 w-0.5 h-[calc(100%+1.5rem)] bg-gray-200 z-0"></div>
                    )}

                    <div className="bg-gray-50 rounded-xl p-4 border border-gray-100 shadow-sm">
                      <div className="flex items-center gap-2 mb-2 flex-wrap">
                        <span className="font-semibold text-primary-700">{log.action}</span>
                        {log.user_username && (
                          <span className="text-xs bg-primary-100 text-primary-700 px-2.5 py-1 rounded-full font-medium">
                            {log.user_username} ({log.user_role})
                          </span>
                        )}
                        <span className="text-xs text-gray-500 ml-auto">
                          {moment(log.created_at).format('HH:mm')}
                        </span>
                      </div>
                      <div className="text-sm text-gray-700 mb-2">
                        <span className="font-medium">Status:</span>
                        <span className="ml-1 px-2 py-0.5 bg-yellow-100 text-yellow-800 rounded-full text-xs">
                          {log.old_status}
                        </span>
                        <span className="mx-1">→</span>
                        <span className="px-2 py-0.5 bg-green-100 text-green-800 rounded-full text-xs">
                          {log.new_status}
                        </span>
                      </div>
                      <div className="text-sm text-gray-600 bg-white p-3 rounded-lg border border-gray-200">
                        {log.description}
                      </div>
                      <div className="text-xs text-gray-400 mt-2">
                        {moment(log.created_at).format('DD MMM YYYY')}
                      </div>
                    </div>
                  </div>
                ))}

                {resolutionHistory.length === 0 && (
                  <div className="text-center py-12">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gray-100 mb-4">
                      <AlertTriangle size={32} className="text-gray-400" />
                    </div>
                    <h3 className="text-lg font-medium text-gray-900 mb-1">No Transaction History</h3>
                    <p className="text-gray-500">No resolution actions have been recorded for this transaction.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ArbitrationPage;