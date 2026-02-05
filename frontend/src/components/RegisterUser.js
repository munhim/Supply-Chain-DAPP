import React, { useState } from 'react';
import { ethers } from 'ethers';
import { ensurePolygonAmoy } from '../utils/network';

function RegisterUser({ contract, account, isSelfRegistration = false, isOwner = false }) {
  const [userAddress, setUserAddress] = useState('');
  const [role, setRole] = useState('1');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);

  // Check registration status
  const checkStatus = async () => {
    if (!contract || !account) return;
    
    try {
      await ensurePolygonAmoy();
      const isRegistered = await contract.isUserRegistered(account);
      const pendingRequest = await contract.getRegistrationRequest(account);
      
      if (isRegistered) {
        const userRole = await contract.getUserRole(account);
        setMessage({ 
          type: 'success', 
          text: `You are registered with role: ${['', 'Manufacturer', 'Distributor', 'Retailer', 'Customer'][parseInt(userRole)]}. Please refresh the page.` 
        });
      } else if (pendingRequest && pendingRequest.exists) {
        setMessage({ 
          type: 'info', 
          text: `You have a pending request for role: ${['', 'Manufacturer', 'Distributor', 'Retailer', 'Customer'][parseInt(pendingRequest.requestedRole)]}. Waiting for owner approval.` 
        });
      } else {
        setMessage({ 
          type: 'info', 
          text: 'You are not registered and have no pending requests. You can submit a registration request.' 
        });
      }
    } catch (error) {
      console.error('Error checking status:', error);
      setMessage({ 
        type: 'error', 
        text: 'Failed to check status. Please try again.' 
      });
    }
  };

  // Handle registration request (for non-owner users)
  const handleRequestRegistration = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      await ensurePolygonAmoy();

      // Check if user is already registered
      const isRegistered = await contract.isUserRegistered(account);
      if (isRegistered) {
        throw new Error('You are already registered. Please refresh the page.');
      }

      // Check if user already has a pending request
      try {
        const pendingRequest = await contract.getRegistrationRequest(account);
        console.log('Pending request check:', pendingRequest);
        if (pendingRequest && pendingRequest.exists) {
          const roleNames = ['', 'Manufacturer', 'Distributor', 'Retailer', 'Customer'];
          const requestedRole = roleNames[parseInt(pendingRequest.requestedRole)] || 'Unknown';
          throw new Error(`You already have a pending registration request for role: ${requestedRole}. Please wait for owner approval or cancel the existing request.`);
        }
      } catch (checkError) {
        // If it's our custom error, throw it
        if (checkError.message && checkError.message.includes('pending registration request')) {
          throw checkError;
        }
        // If check fails for other reasons, continue - might be first request
        console.log('Could not check pending request:', checkError);
      }

      const gasPrice = ethers.parseUnits('30', 'gwei');
      
      // Estimate gas first, then add 20% buffer
      let gasLimit;
      try {
        const estimatedGas = await contract.requestRegistration.estimateGas(parseInt(role));
        console.log('Estimated gas:', estimatedGas.toString());
        gasLimit = estimatedGas + (estimatedGas / 5n); // Add 20% buffer (divide by 5 = 20%)
        console.log('Gas limit with buffer:', gasLimit.toString());
      } catch (estimateError) {
        console.error('Gas estimation failed:', estimateError);
        // If estimation fails, it might mean the transaction will revert
        // Try to extract the revert reason
        if (estimateError.reason) {
          throw new Error(`Transaction will fail: ${estimateError.reason}`);
        } else if (estimateError.message && estimateError.message.includes('revert')) {
          throw new Error('Transaction will revert. You may already be registered or have a pending request.');
        }
        gasLimit = 150000; // Higher default if estimation fails
      }
      
      const tx = await contract.requestRegistration(parseInt(role), {
        gasPrice: gasPrice,
        gasLimit: gasLimit
      });
      setMessage({ type: 'info', text: 'Registration request submitted. Waiting for owner approval...' });
      
      await tx.wait();
      setMessage({ type: 'success', text: 'Registration request submitted successfully! The owner will review your request.' });
      setRole('1');
    } catch (error) {
      console.error('Error requesting registration:', error);
      console.error('Full error object:', JSON.stringify(error, null, 2));
      
      let errorMessage = 'Failed to submit registration request';
      
      // Try to extract revert reason from various error formats
      if (error.reason) {
        errorMessage = error.reason;
      } else if (error.data?.message) {
        errorMessage = error.data.message;
      } else if (error.error?.message) {
        errorMessage = error.error.message;
      } else if (error.error?.data?.message) {
        errorMessage = error.error.data.message;
      } else if (error.message) {
        // Use the message directly if it's already user-friendly
        if (error.message.includes('Transaction will fail') || 
            error.message.includes('pending registration request') ||
            error.message.includes('already registered')) {
          errorMessage = error.message;
        } else if (error.message.includes('already registered')) {
          errorMessage = 'You are already registered. Please refresh the page.';
        } else if (error.message.includes('Request already pending') || error.message.includes('pending')) {
          errorMessage = 'You already have a pending registration request. Please wait for owner approval.';
        } else if (error.message.includes('Invalid role')) {
          errorMessage = 'Invalid role selected. Please choose a valid role (1-4).';
        } else if (error.message.includes('revert')) {
          errorMessage = 'Transaction reverted. Check console for details or use "Check My Status" button.';
        } else {
          errorMessage = error.message;
        }
      }
      
      // Check receipt for revert reason
      if (error.receipt && error.receipt.status === 0) {
        errorMessage = 'Transaction reverted. You may already be registered or have a pending request. Use "Check My Status" to verify.';
      }
      
      setMessage({ 
        type: 'error', 
        text: errorMessage
      });
    } finally {
      setLoading(false);
    }
  };

  // Handle direct registration (for owner only)
  const handleDirectRegistration = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      await ensurePolygonAmoy();

      const addressToRegister = isSelfRegistration ? account : userAddress;
      if (!ethers.isAddress(addressToRegister)) {
        throw new Error('Invalid Ethereum address');
      }

      // Check if user is already registered
      const isRegistered = await contract.isUserRegistered(addressToRegister);
      if (isRegistered) {
        throw new Error('This address is already registered.');
      }

      const gasPrice = ethers.parseUnits('30', 'gwei');
      
      // Estimate gas first, then add 20% buffer
      let gasLimit;
      try {
        const estimatedGas = await contract.registerUser.estimateGas(addressToRegister, parseInt(role));
        gasLimit = estimatedGas + (estimatedGas / 5n); // Add 20% buffer
      } catch (estimateError) {
        console.error('Gas estimation failed:', estimateError);
        if (estimateError.reason) {
          throw new Error(`Cannot register user: ${estimateError.reason}`);
        }
        gasLimit = 100000; // Higher default if estimation fails
      }
      
      const tx = await contract.registerUser(addressToRegister, parseInt(role), {
        gasPrice: gasPrice,
        gasLimit: gasLimit
      });
      setMessage({ type: 'info', text: 'Transaction submitted. Waiting for confirmation...' });
      
      await tx.wait();
      setMessage({ type: 'success', text: 'User registered successfully!' });
      
      if (isSelfRegistration) {
        setTimeout(() => {
          window.location.reload();
        }, 2000);
      } else {
        setUserAddress('');
        setRole('1');
      }
    } catch (error) {
      console.error('Error registering user:', error);
      let errorMessage = 'Failed to register user';
      
      if (error.reason) {
        errorMessage = error.reason;
      } else if (error.message) {
        errorMessage = error.message;
      } else if (error.data?.message) {
        errorMessage = error.data.message;
      } else if (error.error?.message) {
        errorMessage = error.error.message;
      } else if (error.error?.data?.message) {
        errorMessage = error.error.data.message;
      }
      
      setMessage({ 
        type: 'error', 
        text: errorMessage
      });
    } finally {
      setLoading(false);
    }
  };

  // If owner, show direct registration form
  if (isOwner && !isSelfRegistration) {
    return (
      <div className="card">
        <h2>Register New User (Direct)</h2>
        
        {message && (
          <div className={message.type === 'error' ? 'error' : message.type === 'success' ? 'success' : 'loading'}>
            {message.text}
          </div>
        )}

        <form onSubmit={handleDirectRegistration}>
          <div className="form-group">
            <label>User Address</label>
            <input
              type="text"
              value={userAddress}
              onChange={(e) => setUserAddress(e.target.value)}
              placeholder="0x..."
              required
            />
          </div>

          <div className="form-group">
            <label>Role</label>
            <select value={role} onChange={(e) => setRole(e.target.value)} required>
              <option value="1">Manufacturer</option>
              <option value="2">Distributor</option>
              <option value="3">Retailer</option>
              <option value="4">Customer</option>
            </select>
          </div>

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Registering...' : 'Register User'}
          </button>
        </form>
      </div>
    );
  }

  // For non-owner users, show request form
  return (
    <div className="card">
      <h2>{isSelfRegistration ? 'Request Registration' : 'Register New User'}</h2>
      
      {message && (
        <div className={message.type === 'error' ? 'error' : message.type === 'success' ? 'success' : message.type === 'info' ? 'loading' : 'loading'}>
          {message.text}
        </div>
      )}

      <div style={{ marginBottom: '20px' }}>
        <button 
          type="button" 
          className="btn btn-secondary" 
          onClick={checkStatus}
          style={{ marginBottom: '10px' }}
        >
          Check My Status
        </button>
      </div>

      <form onSubmit={handleRequestRegistration}>
        <div className="form-group">
          <label>Request Role</label>
          <select value={role} onChange={(e) => setRole(e.target.value)} required>
            <option value="1">Manufacturer</option>
            <option value="2">Distributor</option>
            <option value="3">Retailer</option>
            <option value="4">Customer</option>
          </select>
        </div>

        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? 'Submitting Request...' : 'Request Registration'}
        </button>
      </form>

      <div style={{ marginTop: '20px', padding: '15px', background: '#f8f9fa', borderRadius: '8px' }}>
        <p style={{ fontSize: '14px', color: '#666' }}>
          <strong>Note:</strong> Your registration request will be sent to the contract owner for approval.
        </p>
      </div>
    </div>
  );
}

export default RegisterUser;

