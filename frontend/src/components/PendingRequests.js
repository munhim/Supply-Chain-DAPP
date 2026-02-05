import React, { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import { ensurePolygonAmoy } from '../utils/network';

function PendingRequests({ contract, account, onRefresh }) {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(null);
  const [message, setMessage] = useState(null);

  const fetchRequests = async () => {
    if (!contract) return;

    setLoading(true);
    try {
      await ensurePolygonAmoy();
      
      const addresses = await contract.getPendingRequestAddresses();
      const requestList = [];

      for (let i = 0; i < addresses.length; i++) {
        try {
          const request = await contract.getRegistrationRequest(addresses[i]);
          if (request.exists) {
            requestList.push({
              address: addresses[i],
              role: parseInt(request.requestedRole),
              timestamp: request.timestamp.toString()
            });
          }
        } catch (err) {
          console.error(`Error fetching request ${i}:`, err);
        }
      }

      setRequests(requestList);
    } catch (error) {
      console.error('Error fetching requests:', error);
      setMessage({ type: 'error', text: 'Failed to fetch pending requests' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();

    // Listen for events
    if (contract) {
      const filterRequested = contract.filters.RegistrationRequested();
      const filterApproved = contract.filters.RegistrationApproved();
      const filterRejected = contract.filters.RegistrationRejected();

      contract.on(filterRequested, () => {
        fetchRequests();
      });

      contract.on(filterApproved, () => {
        fetchRequests();
        if (onRefresh) onRefresh();
      });

      contract.on(filterRejected, () => {
        fetchRequests();
      });

      return () => {
        contract.removeAllListeners();
      };
    }
  }, [contract]);

  const handleApprove = async (requesterAddress) => {
    setProcessing(requesterAddress);
    setMessage(null);

    try {
      await ensurePolygonAmoy();

      // Pre-check: Verify request still exists
      const pendingRequest = await contract.getRegistrationRequest(requesterAddress);
      if (!pendingRequest || !pendingRequest.exists) {
        throw new Error('This request no longer exists. It may have been approved or rejected already.');
      }

      // Pre-check: Verify user is not already registered
      const isRegistered = await contract.isUserRegistered(requesterAddress);
      if (isRegistered) {
        throw new Error('This user is already registered. The request list may be outdated.');
      }

      const gasPrice = ethers.parseUnits('30', 'gwei');
      
      // Estimate gas first, then add 20% buffer
      let gasLimit;
      try {
        const estimatedGas = await contract.approveRequest.estimateGas(requesterAddress);
        gasLimit = estimatedGas + (estimatedGas / 5n); // Add 20% buffer
      } catch (estimateError) {
        console.error('Gas estimation failed:', estimateError);
        if (estimateError.reason) {
          throw new Error(`Cannot approve: ${estimateError.reason}`);
        }
        gasLimit = 100000; // Higher default if estimation fails
      }

      const tx = await contract.approveRequest(requesterAddress, {
        gasPrice: gasPrice,
        gasLimit: gasLimit
      });

      setMessage({ type: 'info', text: 'Transaction submitted. Waiting for confirmation...' });
      await tx.wait();
      setMessage({ type: 'success', text: 'Registration request approved!' });
      
      await fetchRequests();
      if (onRefresh) onRefresh();
    } catch (error) {
      console.error('Error approving request:', error);
      let errorMessage = 'Failed to approve request';
      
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
      setProcessing(null);
    }
  };

  const handleReject = async (requesterAddress) => {
    setProcessing(requesterAddress);
    setMessage(null);

    try {
      await ensurePolygonAmoy();

      // Pre-check: Verify request still exists
      const pendingRequest = await contract.getRegistrationRequest(requesterAddress);
      if (!pendingRequest || !pendingRequest.exists) {
        throw new Error('This request no longer exists.');
      }

      const gasPrice = ethers.parseUnits('30', 'gwei');
      
      // Estimate gas first, then add 20% buffer
      let gasLimit;
      try {
        const estimatedGas = await contract.rejectRequest.estimateGas(requesterAddress);
        gasLimit = estimatedGas + (estimatedGas / 5n); // Add 20% buffer
      } catch (estimateError) {
        console.error('Gas estimation failed:', estimateError);
        gasLimit = 100000; // Higher default if estimation fails
      }

      const tx = await contract.rejectRequest(requesterAddress, {
        gasPrice: gasPrice,
        gasLimit: gasLimit
      });

      setMessage({ type: 'info', text: 'Transaction submitted. Waiting for confirmation...' });
      await tx.wait();
      setMessage({ type: 'success', text: 'Registration request rejected!' });
      
      await fetchRequests();
    } catch (error) {
      console.error('Error rejecting request:', error);
      let errorMessage = 'Failed to reject request';
      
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
      setProcessing(null);
    }
  };

  const getRoleName = (role) => {
    const roles = ['', 'Manufacturer', 'Distributor', 'Retailer', 'Customer'];
    return roles[role] || 'Unknown';
  };

  const formatAddress = (address) => {
    if (!address) return 'N/A';
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const formatDate = (timestamp) => {
    const date = new Date(parseInt(timestamp) * 1000);
    return date.toLocaleString();
  };

  if (loading) {
    return (
      <div className="card">
        <h2>Pending Registration Requests</h2>
        <div className="loading">Loading requests...</div>
      </div>
    );
  }

  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h2>Pending Registration Requests ({requests.length})</h2>
        <button className="btn btn-secondary" onClick={fetchRequests}>
          Refresh
        </button>
      </div>

      {message && (
        <div className={message.type === 'error' ? 'error' : message.type === 'success' ? 'success' : 'loading'}>
          {message.text}
        </div>
      )}

      {requests.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '40px', color: '#666' }}>
          <p>No pending registration requests.</p>
        </div>
      ) : (
        <div>
          {requests.map((request, index) => (
            <div
              key={index}
              style={{
                background: '#f8f9fa',
                padding: '20px',
                borderRadius: '8px',
                marginBottom: '15px',
                borderLeft: '4px solid #667eea'
              }}
            >
              <div style={{ marginBottom: '15px' }}>
                <p><strong>Requester:</strong> {formatAddress(request.address)}</p>
                <p><strong>Address:</strong> <code style={{ fontSize: '12px' }}>{request.address}</code></p>
                <p><strong>Requested Role:</strong> 
                  <span style={{ 
                    display: 'inline-block', 
                    padding: '4px 12px', 
                    background: '#667eea', 
                    color: 'white', 
                    borderRadius: '12px', 
                    marginLeft: '10px',
                    fontSize: '14px'
                  }}>
                    {getRoleName(request.role)}
                  </span>
                </p>
                <p><strong>Requested:</strong> {formatDate(request.timestamp)}</p>
              </div>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  className="btn btn-primary"
                  onClick={() => handleApprove(request.address)}
                  disabled={processing === request.address}
                  style={{ flex: 1 }}
                >
                  {processing === request.address ? 'Processing...' : 'Approve'}
                </button>
                <button
                  className="btn btn-secondary"
                  onClick={() => handleReject(request.address)}
                  disabled={processing === request.address}
                  style={{ flex: 1 }}
                >
                  {processing === request.address ? 'Processing...' : 'Reject'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default PendingRequests;

