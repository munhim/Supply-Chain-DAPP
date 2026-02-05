import { ethers } from 'ethers';

// Polygon Amoy network configuration
export const POLYGON_AMOY_CONFIG = {
  chainId: '0x13882', // 80002 in hex
  chainName: 'Polygon Amoy',
  nativeCurrency: {
    name: 'MATIC',
    symbol: 'MATIC',
    decimals: 18,
  },
  rpcUrls: ['https://rpc-amoy.polygon.technology'],
  blockExplorerUrls: ['https://amoy.polygonscan.com'],
};

// Helper function to ensure Polygon Amoy network
export const ensurePolygonAmoy = async () => {
  if (typeof window.ethereum === 'undefined') {
    throw new Error('MetaMask not installed');
  }

  try {
    const provider = new ethers.BrowserProvider(window.ethereum);
    const network = await provider.getNetwork();
    
    if (network.chainId !== BigInt(80002)) {
      // Try to switch to Polygon Amoy
      try {
        await window.ethereum.request({
          method: 'wallet_switchEthereumChain',
          params: [{ chainId: POLYGON_AMOY_CONFIG.chainId }],
        });
        // Wait for network switch
        await new Promise(resolve => setTimeout(resolve, 1000));
      } catch (switchError) {
        // If the chain doesn't exist, add it
        if (switchError.code === 4902) {
          await window.ethereum.request({
            method: 'wallet_addEthereumChain',
            params: [POLYGON_AMOY_CONFIG],
          });
          // Wait for network to be added
          await new Promise(resolve => setTimeout(resolve, 1000));
        } else {
          throw new Error('Please switch to Polygon Amoy network in MetaMask');
        }
      }
    }
    
    // Verify we're on the correct network after switch
    const newProvider = new ethers.BrowserProvider(window.ethereum);
    const newNetwork = await newProvider.getNetwork();
    if (newNetwork.chainId !== BigInt(80002)) {
      throw new Error('Failed to switch to Polygon Amoy network. Please switch manually in MetaMask.');
    }
  } catch (error) {
    console.error('Network switch error:', error);
    throw error;
  }
};

// Check current network
export const checkNetwork = async () => {
  if (typeof window.ethereum === 'undefined') {
    return false;
  }

  try {
    const provider = new ethers.BrowserProvider(window.ethereum);
    const network = await provider.getNetwork();
    return network.chainId === BigInt(80002);
  } catch (error) {
    console.error('Network check error:', error);
    return false;
  }
};

