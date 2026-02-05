import React, { useState, useEffect } from 'react';
import { ensurePolygonAmoy } from '../utils/network';

function ViewProducts({ contract, account, onProductSelect }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchProducts = async () => {
    if (!contract) return;

    setLoading(true);
    setError(null);

    try {
      // Ensure we're on Polygon Amoy network
      await ensurePolygonAmoy();
      const productCount = await contract.getProductCount();
      const count = parseInt(productCount.toString());
      
      const productList = [];
      
      for (let i = 1; i <= count; i++) {
        try {
          const product = await contract.getProduct(i);
          productList.push({
            productId: product.productId.toString(),
            productName: product.productName,
            description: product.description,
            currentOwner: product.currentOwner,
            status: parseInt(product.status),
            timestamp: product.timestamp.toString(),
            manufacturer: product.manufacturer
          });
        } catch (err) {
          console.error(`Error fetching product ${i}:`, err);
        }
      }
      
      setProducts(productList);
    } catch (error) {
      console.error('Error fetching products:', error);
      setError('Failed to fetch products');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
    
    // Listen for events
    if (contract) {
      const filterRegistered = contract.filters.ProductRegistered();
      const filterTransferred = contract.filters.ProductTransferred();
      
      contract.on(filterRegistered, () => {
        fetchProducts();
      });
      
      contract.on(filterTransferred, () => {
        fetchProducts();
      });
      
      return () => {
        contract.removeAllListeners();
      };
    }
  }, [contract]);

  const getStatusName = (status) => {
    const statuses = ['Manufactured', 'In Transit', 'Delivered', 'Sold'];
    return statuses[status] || 'Unknown';
  };

  const getStatusClass = (status) => {
    const classes = ['status-manufactured', 'status-intransit', 'status-delivered', 'status-sold'];
    return classes[status] || '';
  };

  const formatAddress = (address) => {
    if (!address) return 'N/A';
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  if (loading) {
    return (
      <div className="card">
        <h2>All Products</h2>
        <div className="loading">Loading products...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card">
        <h2>All Products</h2>
        <div className="error">{error}</div>
        <button className="btn btn-primary" onClick={fetchProducts}>
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h2>All Products ({products.length})</h2>
        <button className="btn btn-secondary" onClick={fetchProducts}>
          Refresh
        </button>
      </div>

      {products.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '40px', color: '#666' }}>
          <p>No products registered yet.</p>
          <p>Register a product to get started!</p>
        </div>
      ) : (
        <div className="product-grid">
          {products.map((product) => (
            <div
              key={product.productId}
              className="product-card"
              onClick={() => onProductSelect(product.productId)}
            >
              <h3>{product.productName}</h3>
              <p><strong>ID:</strong> #{product.productId}</p>
              <p><strong>Description:</strong> {product.description}</p>
              <p><strong>Owner:</strong> {formatAddress(product.currentOwner)}</p>
              <p><strong>Manufacturer:</strong> {formatAddress(product.manufacturer)}</p>
              <span className={`status-badge ${getStatusClass(product.status)}`}>
                {getStatusName(product.status)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default ViewProducts;

