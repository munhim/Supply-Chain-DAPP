import React, { useState } from 'react';
import { ethers } from 'ethers';
import { ensurePolygonAmoy } from '../utils/network';

function RegisterProduct({ contract, account, onRefresh }) {
  const [productName, setProductName] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      await ensurePolygonAmoy();

      const gasPrice = ethers.parseUnits('30', 'gwei');
      
      // Estimate gas first, then add 20% buffer
      let gasLimit;
      try {
        const estimatedGas = await contract.registerProduct.estimateGas(productName, description);
        gasLimit = estimatedGas + (estimatedGas / 5n); // Add 20% buffer
      } catch (estimateError) {
        console.error('Gas estimation failed:', estimateError);
        if (estimateError.reason) {
          throw new Error(`Cannot register product: ${estimateError.reason}`);
        }
        gasLimit = 200000; // Higher default if estimation fails
      }
      
      const tx = await contract.registerProduct(productName, description, {
        gasPrice: gasPrice,
        gasLimit: gasLimit
      });
      setMessage({ type: 'info', text: 'Transaction submitted. Waiting for confirmation...' });
      
      const receipt = await tx.wait();
      setMessage({ type: 'success', text: `Product registered successfully! Product ID will be available after confirmation.` });
      
      setProductName('');
      setDescription('');
      
      if (onRefresh) {
        onRefresh();
      }
    } catch (error) {
      console.error('Error registering product:', error);
      let errorMessage = 'Failed to register product';
      
      if (error.reason) {
        errorMessage = error.reason;
      } else if (error.message) {
        errorMessage = error.message;
      } else if (error.data?.message) {
        errorMessage = error.data.message;
      } else if (error.error?.message) {
        errorMessage = error.error.message;
      }
      
      setMessage({ 
        type: 'error', 
        text: errorMessage
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card">
      <h2>Register New Product</h2>
      
      {message && (
        <div className={message.type === 'error' ? 'error' : message.type === 'success' ? 'success' : 'loading'}>
          {message.text}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Product Name</label>
          <input
            type="text"
            value={productName}
            onChange={(e) => setProductName(e.target.value)}
            placeholder="Enter product name"
            required
          />
        </div>

        <div className="form-group">
          <label>Description</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Enter product description"
            required
          />
        </div>

        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? 'Registering...' : 'Register Product'}
        </button>
      </form>
    </div>
  );
}

export default RegisterProduct;

