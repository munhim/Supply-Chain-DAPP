import React, { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import './App.css';
import Header from './components/Header';
import ConnectWallet from './components/ConnectWallet';
import RegisterUser from './components/RegisterUser';
import RegisterProduct from './components/RegisterProduct';
import TransferProduct from './components/TransferProduct';
import ViewProducts from './components/ViewProducts';
import ProductDetails from './components/ProductDetails';
import PendingRequests from './components/PendingRequests';
import { ensurePolygonAmoy, checkNetwork } from './utils/network';

const CONTRACT_ABI = [
  "function registerUser(address _user, uint8 _role) external",
  "function requestRegistration(uint8 _role) external",
  "function approveRequest(address _requester) external",
  "function rejectRequest(address _requester) external",
  "function getPendingRequestAddresses() external view returns (address[])",
  "function getRegistrationRequest(address _requester) external view returns (tuple(address requester, uint8 requestedRole, uint256 timestamp, bool exists))",
  "function getPendingRequestCount() external view returns (uint256)",
  "function owner() external view returns (address)",
  "function registerProduct(string memory _productName, string memory _description) external returns (uint256)",
  "function transferProduct(uint256 _productId, address _to, uint8 _newStatus, string memory _notes) external",
  "function getProduct(uint256 _productId) external view returns (tuple(uint256 productId, string productName, string description, address currentOwner, uint8 status, uint256 timestamp, address manufacturer))",
  "function getProductHistory(uint256 _productId) external view returns (tuple(uint256 timestamp, address from, address to, uint8 status, string notes)[])",
  "function getUserRole(address _user) external view returns (uint8)",
  "function isUserRegistered(address _user) external view returns (bool)",
  "function getProductCount() external view returns (uint256)",
  "function products(uint256) external view returns (uint256 productId, string memory productName, string memory description, address currentOwner, uint8 status, uint256 timestamp, address manufacturer)",
  "event ProductRegistered(uint256 indexed productId, string productName, address indexed manufacturer)",
  "event ProductTransferred(uint256 indexed productId, address indexed from, address indexed to, uint8 newStatus)",
  "event RegistrationRequested(address indexed requester, uint8 requestedRole, uint256 timestamp)",
  "event RegistrationApproved(address indexed requester, uint8 role)",
  "event RegistrationRejected(address indexed requester)"
];

const CONTRACT_ADDRESS = process.env.REACT_APP_CONTRACT_ADDRESS || "0xfB781ACAC0E745e55A99cd99AAc424FC92361594";

function App() {
  const [account, setAccount] = useState(null);
  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);
  const [contract, setContract] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [isRegistered, setIsRegistered] = useState(false);
  const [isOwner, setIsOwner] = useState(false);
  const [activeTab, setActiveTab] = useState('products');
  const [selectedProduct, setSelectedProduct] = useState(null);

  // Connect to wallet
  const connectWallet = async () => {
    if (typeof window.ethereum !== 'undefined') {
      try {
        // Ensure we're on Polygon Amoy network
        await ensurePolygonAmoy();

        const provider = new ethers.BrowserProvider(window.ethereum);
        await provider.send("eth_requestAccounts", []);
        const signer = await provider.getSigner();
        const address = await signer.getAddress();
        
        setProvider(provider);
        setSigner(signer);
        setAccount(address);
        
        const contractInstance = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
        setContract(contractInstance);
        
        // Check if user is owner
        const ownerAddress = await contractInstance.owner();
        const isContractOwner = address.toLowerCase() === ownerAddress.toLowerCase();
        setIsOwner(isContractOwner);
        
        // Owner doesn't need to be registered - they just manage requests
        
        // Check user registration (will refresh after auto-registration)
        await checkUserRegistration(address, contractInstance);
      } catch (error) {
        console.error("Error connecting wallet:", error);
        alert("Failed to connect wallet. Please make sure MetaMask is installed and switch to Polygon Amoy network.");
      }
    } else {
      alert("Please install MetaMask to use this DApp!");
    }
  };

  // Check network on app load and when account changes
  useEffect(() => {
    const verifyNetwork = async () => {
      if (account && typeof window.ethereum !== 'undefined') {
        const isCorrectNetwork = await checkNetwork();
        if (!isCorrectNetwork) {
          try {
            await ensurePolygonAmoy();
          } catch (error) {
            console.error('Network verification failed:', error);
          }
        }
      }
    };

    verifyNetwork();

    // Listen for account changes
    const handleAccountsChanged = async (accounts) => {
      if (accounts.length === 0) {
        // User disconnected
        setAccount(null);
        setContract(null);
        setProvider(null);
        setSigner(null);
        setIsRegistered(false);
        setUserRole(null);
        setIsOwner(false);
      } else if (accounts[0] !== account) {
        // Account switched - reconnect with new account
        try {
          await ensurePolygonAmoy();
          const provider = new ethers.BrowserProvider(window.ethereum);
          const signer = await provider.getSigner();
          const address = await signer.getAddress();
          
          setProvider(provider);
          setSigner(signer);
          setAccount(address);
          
          const contractInstance = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
          setContract(contractInstance);
          
          // Check if user is owner
          const ownerAddress = await contractInstance.owner();
          const isContractOwner = address.toLowerCase() === ownerAddress.toLowerCase();
          setIsOwner(isContractOwner);
          
          // Check user registration
          await checkUserRegistration(address, contractInstance);
        } catch (error) {
          console.error('Error reconnecting after account change:', error);
        }
      }
    };

    // Listen for network changes
    const handleChainChanged = () => {
      window.location.reload();
    };

    if (typeof window.ethereum !== 'undefined') {
      window.ethereum.on('accountsChanged', handleAccountsChanged);
      window.ethereum.on('chainChanged', handleChainChanged);
    }

    return () => {
      if (typeof window.ethereum !== 'undefined') {
        window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
        window.ethereum.removeListener('chainChanged', handleChainChanged);
      }
    };
  }, [account]);

  // Check if user is registered
  const checkUserRegistration = async (address, contractInstance) => {
    try {
      const registered = await contractInstance.isUserRegistered(address);
      setIsRegistered(registered);
      
      if (registered) {
        const role = await contractInstance.getUserRole(address);
        setUserRole(parseInt(role));
      }
    } catch (error) {
      console.error("Error checking registration:", error);
    }
  };

  // Refresh user data
  const refreshUserData = async () => {
    if (account && contract) {
      await checkUserRegistration(account, contract);
    }
  };

  useEffect(() => {
    if (account && contract) {
      refreshUserData();
    }
  }, [account, contract]);

  return (
    <div className="App">
      <Header account={account} />
      
      {!account ? (
        <ConnectWallet onConnect={connectWallet} />
      ) : (
        <div className="main-container">
          <div className="sidebar">
            <div className="user-info">
              <h3>Account</h3>
              <p className="address">{account}</p>
              {isOwner && (
                <div className="role-badge" style={{ background: '#e74c3c' }}>
                  Contract Owner
                </div>
              )}
              {isRegistered && !isOwner && (
                <div className="role-badge">
                  Role: {getRoleName(userRole)}
                </div>
              )}
              {!isRegistered && !isOwner && (
                <p className="not-registered">Not registered</p>
              )}
            </div>
            
            <nav className="nav-menu">
              <button 
                className={activeTab === 'products' ? 'active' : ''}
                onClick={() => setActiveTab('products')}
              >
                View Products
              </button>
              {isOwner && (
                <button 
                  className={activeTab === 'pending-requests' ? 'active' : ''}
                  onClick={() => setActiveTab('pending-requests')}
                >
                  Pending Requests
                </button>
              )}
              {isRegistered && (
                <>
                  {isOwner && (
                    <button 
                      className={activeTab === 'register' ? 'active' : ''}
                      onClick={() => setActiveTab('register')}
                    >
                      Register User (Direct)
                    </button>
                  )}
                  {userRole === 1 && (
                    <button 
                      className={activeTab === 'register-product' ? 'active' : ''}
                      onClick={() => setActiveTab('register-product')}
                    >
                      Register Product
                    </button>
                  )}
                  {(userRole === 1 || userRole === 2 || userRole === 3) && (
                    <button 
                      className={activeTab === 'transfer' ? 'active' : ''}
                      onClick={() => setActiveTab('transfer')}
                    >
                      Transfer Product
                    </button>
                  )}
                </>
              )}
              {!isRegistered && !isOwner && (
                <button 
                  className={activeTab === 'register-user' ? 'active' : ''}
                  onClick={() => setActiveTab('register-user')}
                >
                  Register as User
                </button>
              )}
            </nav>
          </div>

          <div className="content">
            {activeTab === 'products' && (
              <ViewProducts 
                contract={contract} 
                account={account}
                onProductSelect={setSelectedProduct}
              />
            )}
            
            {activeTab === 'pending-requests' && isOwner && (
              <PendingRequests contract={contract} account={account} onRefresh={refreshUserData} />
            )}

            {activeTab === 'register' && isOwner && (
              <RegisterUser contract={contract} account={account} isOwner={true} />
            )}
            
            {activeTab === 'register-user' && !isRegistered && (
              <RegisterUser contract={contract} account={account} isSelfRegistration={true} />
            )}
            
            {activeTab === 'register-product' && userRole === 1 && (
              <RegisterProduct contract={contract} account={account} onRefresh={refreshUserData} />
            )}
            
            {activeTab === 'transfer' && (userRole === 1 || userRole === 2 || userRole === 3) && (
              <TransferProduct 
                contract={contract} 
                account={account} 
                userRole={userRole}
                onRefresh={refreshUserData}
              />
            )}

            {selectedProduct && (
              <ProductDetails 
                contract={contract}
                productId={selectedProduct}
                onClose={() => setSelectedProduct(null)}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function getRoleName(role) {
  const roles = ['Owner', 'Manufacturer', 'Distributor', 'Retailer', 'Customer'];
  return roles[role] || 'Unknown';
}

export default App;

