# Supply Chain DApp

A decentralized application (DApp) for managing supply chain lifecycle using blockchain technology built on Polygon Amoy network.

## Overview

This project implements a transparent and immutable supply chain management system where products can be tracked from manufacturing through delivery and sale. The system uses smart contracts to enforce role-based access control and maintain a complete history of product transfers.

## Features

### Core Functionality
- **Product Registration**: Manufacturers can register products on the blockchain
- **Product Transfer**: Track product movement through the supply chain with status updates
- **Role-Based Access Control**: Different user roles (Manufacturer, Distributor, Retailer, Customer) with specific permissions
- **Transfer History**: Complete audit trail of all product movements and status changes
- **User Registration**: Request-based approval system for user registration

### Product Status Tracking
- **Manufactured**: Initial product status when registered
- **In Transit**: Product is being transported
- **Delivered**: Product reached its destination
- **Sold**: Final product status

### User Roles
- **Manufacturer**: Can register and transfer products
- **Distributor**: Can manage product distribution
- **Retailer**: Can handle retail operations
- **Customer**: End consumer in the supply chain

## Tech Stack

### Blockchain
- **Smart Contract**: Solidity ^0.8.20
- **Network**: Polygon Amoy (Testnet)
- **Framework**: Hardhat

### Frontend
- **Framework**: React 18
- **Web3 Integration**: Ethers.js v6
- **Styling**: CSS

### Dependencies
- OpenZeppelin Contracts v5.0.0 (Security standards)
- dotenv (Environment configuration)

## Project Structure

```
supply-chain-dapp/
├── contracts/
│   └── Munhim_supplychain.sol    # Main smart contract
├── scripts/
│   ├── deploy.js                  # Deployment script
│   └── copy-abi.js               # ABI copy utility
├── test/
│   └── Munhim_supplychain.test.js # Contract tests
├── frontend/
│   ├── src/
│   │   ├── App.js               # Main React component
│   │   ├── components/          # React components
│   │   │   ├── ConnectWallet.js
│   │   │   ├── RegisterUser.js
│   │   │   ├── RegisterProduct.js
│   │   │   ├── TransferProduct.js
│   │   │   ├── ViewProducts.js
│   │   │   ├── ProductDetails.js
│   │   │   └── PendingRequests.js
│   │   ├── utils/
│   │   │   └── network.js       # Network utilities
│   │   └── contract-abi.json    # Contract ABI
│   └── public/
├── artifacts/                    # Compiled contracts
├── cache/                        # Hardhat cache
├── hardhat.config.js            # Hardhat configuration
├── package.json                 # Backend dependencies
└── README.md                    # This file
```

## Getting Started

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn
- MetaMask browser extension
- Polygon Amoy testnet configured in MetaMask

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd supply-chain-dapp
   ```

2. **Install dependencies**
   ```bash
   npm install
   cd frontend && npm install && cd ..
   ```

3. **Configure environment variables**
   Create a `.env` file in the root directory:
   ```
   POLYGON_AMOY_RPC_URL=https://rpc-amoy.polygon.technology
   PRIVATE_KEY=your_private_key_here
   POLYGONSCAN_API_KEY=your_polygonscan_api_key
   ```

### Running the Project

#### Backend (Smart Contract)

1. **Compile the contract**
   ```bash
   npm run compile
   ```

2. **Run tests**
   ```bash
   npm run test
   ```

3. **Deploy to Polygon Amoy**
   ```bash
   npm run deploy:amoy
   ```

4. **Update contract address**
   After deployment, update the `CONTRACT_ADDRESS` in `frontend/src/App.js` with the deployed contract address.

#### Frontend

1. **Set environment variables**
   Create `.env` file in `frontend/` directory:
   ```
   REACT_APP_CONTRACT_ADDRESS=your_deployed_contract_address
   ```

2. **Start the development server**
   ```bash
   npm run frontend
   ```
   The application will open at `http://localhost:3000`

## Usage Guide

### 1. Connect Wallet
- Click "Connect Wallet" button
- Approve the MetaMask connection
- Ensure you're on Polygon Amoy network

### 2. Register as User
- If not registered, click "Register User"
- Select your role (Manufacturer, Distributor, Retailer, or Customer)
- Submit the registration request
- Wait for contract owner approval

### 3. Register a Product (Manufacturer only)
- Navigate to "Register Product" tab
- Enter product name and description
- Submit to register on blockchain

### 4. Transfer Product
- Go to "Transfer Product" tab
- Select product ID
- Choose recipient address and new status
- Add transfer notes
- Confirm the transaction

### 5. View Products
- Browse all products in the supply chain
- Click on a product to view detailed transfer history
- See timestamps, status changes, and notes for each transfer

### 6. Manage Requests (Owner only)
- View pending user registration requests
- Approve or reject requests from interested users

## Smart Contract Functions

### User Management
- `registerUser(address _user, uint8 _role)` - Register a user (owner only)
- `requestRegistration(uint8 _role)` - Request user registration
- `approveRequest(address _requester)` - Approve registration request (owner only)
- `rejectRequest(address _requester)` - Reject registration request (owner only)

### Product Management
- `registerProduct(string memory _productName, string memory _description)` - Register new product
- `transferProduct(uint256 _productId, address _to, uint8 _newStatus, string memory _notes)` - Transfer product
- `getProduct(uint256 _productId)` - Get product details
- `getProductHistory(uint256 _productId)` - Get complete transfer history
- `getProductCount()` - Get total products registered

### Query Functions
- `getUserRole(address _user)` - Get user's role
- `isUserRegistered(address _user)` - Check if user is registered
- `getPendingRequestAddresses()` - Get all pending registration requests
- `getRegistrationRequest(address _requester)` - Get specific registration request details

## Events

The contract emits events for important actions:
- `ProductRegistered` - When a product is registered
- `ProductTransferred` - When a product is transferred
- `RegistrationRequested` - When a user requests registration
- `RegistrationApproved` - When registration is approved
- `RegistrationRejected` - When registration is rejected

## Network Configuration

- **Network Name**: Polygon Amoy
- **Chain ID**: 80002
- **RPC URL**: https://rpc-amoy.polygon.technology
- **Block Explorer**: https://amoy.polygonscan.com
- **Test Faucet**: https://faucet.polygon.technology/

## Scripts

```bash
npm run clean          # Clean hardhat artifacts
npm run compile        # Compile smart contracts
npm run test          # Run contract tests
npm run deploy:amoy   # Deploy to Polygon Amoy testnet
npm run node          # Start local Hardhat node
npm run frontend      # Start React development server
npm run copy-abi      # Copy contract ABI to frontend
```

## Security Considerations

- The contract is based on OpenZeppelin standards
- Owner-based authorization for critical functions
- Role-based access control for supply chain operations
- All transactions are immutable and recorded on the blockchain
- Always verify contract addresses before interacting

## Testing

Run the test suite:
```bash
npm run test
```

Tests cover:
- Product registration
- Product transfer logic
- User registration and approval flow
- Role-based access control
- Transfer history tracking

## Deployment

The project is configured for deployment on Polygon Amoy testnet. Ensure:
1. `.env` file is properly configured with RPC URL and private key
2. Your account has sufficient test MATIC tokens for gas fees
3. Run `npm run deploy:amoy` to deploy the contract

## Troubleshooting

### MetaMask Connection Issues
- Ensure MetaMask is installed and active
- Check if you're on Polygon Amoy network
- Try refreshing the page

### Transaction Failures
- Check wallet balance (need MATIC for gas)
- Verify user has appropriate role for the action
- Ensure contract address is correct in App.js

### Contract Interaction Errors
- Verify contract ABI matches deployed contract version
- Check if contract address is still valid
- Try switching networks and reconnecting

## License

MIT

## Author

Munhim

## Support

For issues or questions, please refer to the contract code and frontend components for detailed implementation logic.
