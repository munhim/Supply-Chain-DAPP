import React, { useState, useEffect } from 'react';
import { ensurePolygonAmoy } from '../utils/network';

function ProductDetails({ contract, productId, onClose }) {
  const [product, setProduct] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchProductDetails = async () => {
      if (!contract || !productId) return;

      setLoading(true);
      setError(null);

      try {
        // Ensure we're on Polygon Amoy network
        await ensurePolygonAmoy();
        
        const productData = await contract.getProduct(productId);
        const historyData = await contract.getProductHistory(productId);

        setProduct({
          productId: productData.productId.toString(),
          productName: productData.productName,
          description: productData.description,
          currentOwner: productData.currentOwner,
          status: parseInt(productData.status),
          timestamp: productData.timestamp.toString(),
          manufacturer: productData.manufacturer
        });

        setHistory(historyData.map(item => ({
          timestamp: item.timestamp.toString(),
          from: item.from,
          to: item.to,
          status: parseInt(item.status),
          notes: item.notes
        })));
      } catch (error) {
        console.error('Error fetching product details:', error);
        setError('Failed to fetch product details');
      } finally {
        setLoading(false);
      }
    };

    fetchProductDetails();
  }, [contract, productId]);

  const getStatusName = (status) => {
    const statuses = ['Manufactured', 'In Transit', 'Delivered', 'Sold'];
    return statuses[status] || 'Unknown';
  };

  const formatAddress = (address) => {
    if (!address || address === '0x0000000000000000000000000000000000000000') {
      return 'System';
    }
    return `${address.slice(0, 10)}...${address.slice(-8)}`;
  };

  const formatDate = (timestamp) => {
    const date = new Date(parseInt(timestamp) * 1000);
    return date.toLocaleString();
  };

  if (loading) {
    return (
      <div className="modal-overlay" onClick={onClose}>
        <div className="modal" onClick={(e) => e.stopPropagation()}>
          <div className="loading">Loading product details...</div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="modal-overlay" onClick={onClose}>
        <div className="modal" onClick={(e) => e.stopPropagation()}>
          <div className="error">{error || 'Product not found'}</div>
          <button className="btn btn-secondary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Product Details - {product.productName}</h2>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>

        <div style={{ marginBottom: '30px' }}>
          <h3 style={{ color: '#667eea', marginBottom: '15px' }}>Product Information</h3>
          <div style={{ background: '#f8f9fa', padding: '15px', borderRadius: '8px' }}>
            <p><strong>Product ID:</strong> #{product.productId}</p>
            <p><strong>Name:</strong> {product.productName}</p>
            <p><strong>Description:</strong> {product.description}</p>
            <p><strong>Current Owner:</strong> {formatAddress(product.currentOwner)}</p>
            <p><strong>Manufacturer:</strong> {formatAddress(product.manufacturer)}</p>
            <p><strong>Status:</strong> {getStatusName(product.status)}</p>
            <p><strong>Registered:</strong> {formatDate(product.timestamp)}</p>
          </div>
        </div>

        <div>
          <h3 style={{ color: '#667eea', marginBottom: '15px' }}>Transfer History (Audit Trail)</h3>
          {history.length === 0 ? (
            <p style={{ color: '#666' }}>No transfer history available.</p>
          ) : (
            <div>
              {history.map((item, index) => (
                <div key={index} className="history-item">
                  <p><strong>From:</strong> {formatAddress(item.from)}</p>
                  <p><strong>To:</strong> {formatAddress(item.to)}</p>
                  <p><strong>Status:</strong> {getStatusName(item.status)}</p>
                  {item.notes && <p><strong>Notes:</strong> {item.notes}</p>}
                  <p className="timestamp">{formatDate(item.timestamp)}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <button className="btn btn-secondary" onClick={onClose} style={{ marginTop: '20px' }}>
          Close
        </button>
      </div>
    </div>
  );
}

export default ProductDetails;

