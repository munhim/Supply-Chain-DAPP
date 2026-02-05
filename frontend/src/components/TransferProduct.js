import React, { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import { ensurePolygonAmoy } from '../utils/network';

function TransferProduct({ contract, account, userRole, onRefresh }) {
  const [productId, setProductId] = useState('');
  const [recipientAddress, setRecipientAddress] = useState('');
  const [status, setStatus] = useState('1');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);

  // Set default status based on user role
  useEffect(() => {
    if (userRole === 1) { // Manufacturer
      setStatus('1'); // In Transit
    } else if (userRole === 2) { // Distributor
      setStatus('1'); // Default to In Transit (can also choose Delivered)
    } else if (userRole === 3) { // Retailer
      setStatus('3'); // Sold
    }
  }, [userRole]);

  const getStatusOptions = () => {
    if (userRole === 1) { // Manufacturer
      return [{ value: '1', label: 'In Transit' }];
    } else if (userRole === 2) { // Distributor
      return [
        { value: '1', label: 'In Transit' },
        { value: '2', label: 'Delivered' }
      ];
    } else if (userRole === 3) { // Retailer
      return [{ value: '3', label: 'Sold' }];
    }
    return [];
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      await ensurePolygonAmoy();

      if (!ethers.isAddress(recipientAddress)) {
        throw new Error('Invalid recipient address');
      }

      const gasPrice = ethers.parseUnits('30', 'gwei');
      
      // Estimate gas first, then add 20% buffer
      let gasLimit;
      try {
        const estimatedGas = await contract.transferProduct.estimateGas(
          parseInt(productId),
          recipientAddress,
          parseInt(status),
          notes
        );
        gasLimit = estimatedGas + (estimatedGas / 5n); // Add 20% buffer
      } catch (estimateError) {
        console.error('Gas estimation failed:', estimateError);
        if (estimateError.reason) {
          throw new Error(`Cannot transfer product: ${estimateError.reason}`);
        }
        gasLimit = 150000; // Higher default if estimation fails
      }

      const tx = await contract.transferProduct(
        parseInt(productId),
        recipientAddress,
        parseInt(status),
        notes,
        {
          gasPrice: gasPrice,
          gasLimit: gasLimit
        }
      );
      
      setMessage({ type: 'info', text: 'Transaction submitted. Waiting for confirmation...' });
      
      await tx.wait();
      setMessage({ type: 'success', text: 'Product transferred successfully!' });
      
      setProductId('');
      setRecipientAddress('');
      // Reset status to default based on role
      if (userRole === 3) {
        setStatus('3'); // Retailer -> Sold
      } else {
        setStatus('1'); // Manufacturer/Distributor -> In Transit
      }
      setNotes('');
      
      if (onRefresh) {
        onRefresh();
      }
    } catch (error) {
      console.error('Error transferring product:', error);
      let errorMessage = 'Failed to transfer product';
      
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
      <h2>Transfer Product</h2>
      
      {message && (
        <div className={message.type === 'error' ? 'error' : message.type === 'success' ? 'success' : 'loading'}>
          {message.text}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Product ID</label>
          <input
            type="number"
            value={productId}
            onChange={(e) => setProductId(e.target.value)}
            placeholder="Enter product ID"
            required
            min="1"
          />
        </div>

        <div className="form-group">
          <label>Recipient Address</label>
          <input
            type="text"
            value={recipientAddress}
            onChange={(e) => setRecipientAddress(e.target.value)}
            placeholder="0x..."
            required
          />
        </div>

        <div className="form-group">
          <label>New Status</label>
          <select value={status} onChange={(e) => setStatus(e.target.value)} required>
            {getStatusOptions().map(option => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label>Notes (Optional)</label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Additional notes about the transfer"
          />
        </div>

        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? 'Transferring...' : 'Transfer Product'}
        </button>
      </form>

      <div style={{ marginTop: '20px', padding: '15px', background: '#f8f9fa', borderRadius: '8px' }}>
        <p style={{ fontSize: '14px', color: '#666' }}>
          <strong>Transfer Rules:</strong>
        </p>
        <ul style={{ fontSize: '14px', color: '#666', marginTop: '10px', marginLeft: '20px' }}>
          <li>Manufacturer → Distributor (Status: In Transit)</li>
          <li>Distributor → Retailer (Status: In Transit or Delivered)</li>
          <li>Retailer → Customer (Status: Sold)</li>
        </ul>
      </div>
    </div>
  );
}

export default TransferProduct;

