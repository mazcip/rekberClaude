import { useState, useEffect } from 'react';
import { productAPI } from '../services/api';
import { Eye, Check, X, Ban } from 'lucide-react';
import moment from 'moment';

const ProductModeration = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [productImages, setProductImages] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [adminNote, setAdminNote] = useState('');

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    try {
      const response = await productAPI.getPending();
      if (response.success) {
        setProducts(response.data);
      }
    } catch (error) {
      console.error('Failed to load products:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleView = async (product) => {
    setSelectedProduct(product);
    setShowModal(true);
    
    // Load product images
    try {
      const response = await productAPI.getImages(product.id);
      if (response.success) {
        setProductImages(response.data);
      }
    } catch (error) {
      console.error('Failed to load images:', error);
    }
  };

  const handleModerate = async (action) => {
    if (!selectedProduct) return;

    const actionText = action === 'approve' ? 'approve' : action === 'reject' ? 'reject' : 'ban';
    const confirmed = window.confirm(`Are you sure you want to ${actionText} this product?`);

    if (!confirmed) return;

    setProcessing(true);
    try {
      const response = await productAPI.moderate({
        productId: selectedProduct.id,
        action,
        admin_note: adminNote || null
      });

      if (response.success) {
        alert(response.message);
        setShowModal(false);
        setSelectedProduct(null);
        setAdminNote('');
        loadProducts();
      }
    } catch (error) {
      alert('Failed to moderate product: ' + error.message);
    } finally {
      setProcessing(false);
    }
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(price);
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
        <h1 className="text-2xl font-bold text-gray-800 mb-2">Product Moderation</h1>
        <p className="text-gray-600">Review and approve pending products</p>
      </div>

      {products.length === 0 ? (
        <div className="card text-center py-12">
          <p className="text-gray-500 text-lg">No pending products</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map((product) => (
            <div key={product.id} className="card hover:shadow-md transition-shadow">
              <img
                src={product.thumbnail_url || 'https://via.placeholder.com/300'}
                alt={product.name}
                className="w-full h-48 object-cover rounded-lg mb-4"
                onError={(e) => {
                  e.target.src = 'https://via.placeholder.com/300?text=No+Image';
                }}
              />
              <h3 className="font-semibold text-lg mb-2">{product.name}</h3>
              <p className="text-gray-600 text-sm mb-3 line-clamp-2">{product.description}</p>
              <div className="flex items-center justify-between mb-3">
                <span className="text-primary-600 font-bold text-lg">{formatPrice(product.price)}</span>
                <span className="text-sm text-gray-500">Stock: {product.stock}</span>
              </div>
              <div className="flex items-center justify-between text-sm text-gray-500 mb-3">
                <span>{product.shop_name}</span>
                <span>{product.category_name}</span>
              </div>
              <button
                onClick={() => handleView(product)}
                className="w-full btn btn-primary flex items-center justify-center gap-2"
              >
                <Eye size={16} />
                Review
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Product Detail Modal */}
      {showModal && selectedProduct && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
              <h3 className="text-xl font-semibold">Product Review</h3>
              <button
                onClick={() => setShowModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={24} />
              </button>
            </div>

            <div className="p-6">
              {/* Product Images */}
              <div className="mb-6">
                <h4 className="font-semibold mb-3">Product Images ({productImages.length})</h4>
                <div className="grid grid-cols-2 gap-4">
                  {productImages.map((image) => (
                    <img
                      key={image.id}
                      src={image.image_url}
                      alt="Product"
                      className="w-full h-48 object-cover rounded-lg border"
                      onError={(e) => {
                        e.target.src = 'https://via.placeholder.com/300?text=Image+Error';
                      }}
                    />
                  ))}
                </div>
              </div>

              {/* Product Info */}
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div>
                  <label className="text-sm font-medium text-gray-600">Product Name</label>
                  <p className="text-lg font-semibold">{selectedProduct.name}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600">Category</label>
                  <p className="text-lg">{selectedProduct.category_name}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600">Price</label>
                  <p className="text-lg font-semibold text-primary-600">{formatPrice(selectedProduct.price)}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600">Stock</label>
                  <p className="text-lg">{selectedProduct.stock}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600">Merchant</label>
                  <p className="text-lg">{selectedProduct.shop_name}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600">Type</label>
                  <p className="text-lg">{selectedProduct.is_digital ? 'Digital' : 'Physical'}</p>
                </div>
              </div>

              <div className="mb-6">
                <label className="text-sm font-medium text-gray-600 block mb-2">Description</label>
                <p className="text-gray-700 whitespace-pre-wrap">{selectedProduct.description}</p>
              </div>

              <div className="mb-6">
                <label className="text-sm font-medium text-gray-600 block mb-2">Admin Note (Optional)</label>
                <textarea
                  value={adminNote}
                  onChange={(e) => setAdminNote(e.target.value)}
                  className="input"
                  rows="3"
                  placeholder="Add a note for rejection or ban reason..."
                />
              </div>
            </div>

            <div className="sticky bottom-0 bg-gray-50 px-6 py-4 border-t flex justify-end gap-3">
              <button
                onClick={() => handleModerate('ban')}
                disabled={processing}
                className="btn bg-orange-600 text-white hover:bg-orange-700 flex items-center gap-2"
              >
                <Ban size={18} />
                Ban
              </button>
              <button
                onClick={() => handleModerate('reject')}
                disabled={processing}
                className="btn btn-danger flex items-center gap-2"
              >
                <X size={18} />
                Reject
              </button>
              <button
                onClick={() => handleModerate('approve')}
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

export default ProductModeration;
