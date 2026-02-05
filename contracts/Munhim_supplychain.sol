// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title Munhim Supply Chain Management Contract
 * @author Munhim
 * @notice This contract manages the supply chain lifecycle of products
 * @dev Implements role-based access control for supply chain participants
 */
contract Munhim_supplychain {
    // Enum for product status
    enum ProductStatus {
        Manufactured,
        InTransit,
        Delivered,
        Sold
    }

    // Enum for user roles
    enum Role {
        None,
        Manufacturer,
        Distributor,
        Retailer,
        Customer
    }

    // Product structure
    struct Product {
        uint256 productId;
        string productName;
        string description;
        address currentOwner;
        ProductStatus status;
        uint256 timestamp;
        address manufacturer;
    }

    // Transfer history entry
    struct TransferHistory {
        uint256 timestamp;
        address from;
        address to;
        ProductStatus status;
        string notes;
    }

    // Registration request structure
    struct RegistrationRequest {
        address requester;
        Role requestedRole;
        uint256 timestamp;
        bool exists;
    }

    // State variables
    mapping(uint256 => Product) public products;
    mapping(uint256 => TransferHistory[]) public productHistory;
    mapping(address => Role) public userRoles;
    mapping(address => bool) public registeredUsers;
    mapping(address => RegistrationRequest) public pendingRequests;
    address[] public pendingRequestAddresses;
    
    uint256 public productCount;
    address public owner;

    // Events
    event ProductRegistered(
        uint256 indexed productId,
        string productName,
        address indexed manufacturer
    );
    
    event ProductTransferred(
        uint256 indexed productId,
        address indexed from,
        address indexed to,
        ProductStatus newStatus
    );
    
    event RoleAssigned(
        address indexed user,
        Role role
    );
    
    event UserRegistered(
        address indexed user,
        Role role
    );

    event RegistrationRequested(
        address indexed requester,
        Role requestedRole,
        uint256 timestamp
    );

    event RegistrationApproved(
        address indexed requester,
        Role role
    );

    event RegistrationRejected(
        address indexed requester
    );

    // Modifiers
    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner can perform this action");
        _;
    }

    modifier onlyManufacturer() {
        require(
            userRoles[msg.sender] == Role.Manufacturer,
            "Only manufacturer can perform this action"
        );
        _;
    }

    modifier validProduct(uint256 _productId) {
        require(products[_productId].productId != 0, "Product does not exist");
        _;
    }

    modifier validRole(Role _role) {
        require(_role != Role.None, "Invalid role");
        _;
    }

    constructor() {
        owner = msg.sender;
        productCount = 0;
    }

    /**
     * @notice Request registration with a specific role
     * @param _role Role to request (Manufacturer, Distributor, Retailer, Customer)
     */
    function requestRegistration(Role _role) 
        external 
        validRole(_role) 
    {
        require(!registeredUsers[msg.sender], "User already registered");
        require(!pendingRequests[msg.sender].exists, "Request already pending");
        
        pendingRequests[msg.sender] = RegistrationRequest({
            requester: msg.sender,
            requestedRole: _role,
            timestamp: block.timestamp,
            exists: true
        });
        
        pendingRequestAddresses.push(msg.sender);
        
        emit RegistrationRequested(msg.sender, _role, block.timestamp);
    }

    /**
     * @notice Approve a registration request (Owner only)
     * @param _requester Address of the user who requested registration
     */
    function approveRequest(address _requester) 
        external 
        onlyOwner 
    {
        require(pendingRequests[_requester].exists, "Request does not exist");
        require(!registeredUsers[_requester], "User already registered");
        
        Role requestedRole = pendingRequests[_requester].requestedRole;
        
        // Register the user
        userRoles[_requester] = requestedRole;
        registeredUsers[_requester] = true;
        
        // Remove from pending requests
        delete pendingRequests[_requester];
        _removePendingRequest(_requester);
        
        emit RegistrationApproved(_requester, requestedRole);
        emit UserRegistered(_requester, requestedRole);
        emit RoleAssigned(_requester, requestedRole);
    }

    /**
     * @notice Reject a registration request (Owner only)
     * @param _requester Address of the user who requested registration
     */
    function rejectRequest(address _requester) 
        external 
        onlyOwner 
    {
        require(pendingRequests[_requester].exists, "Request does not exist");
        
        delete pendingRequests[_requester];
        _removePendingRequest(_requester);
        
        emit RegistrationRejected(_requester);
    }

    /**
     * @notice Register a new user with a specific role (Owner only - direct registration)
     * @param _user Address of the user to register
     * @param _role Role to assign (Manufacturer, Distributor, Retailer, Customer)
     */
    function registerUser(address _user, Role _role) 
        external 
        onlyOwner 
        validRole(_role) 
    {
        require(!registeredUsers[_user], "User already registered");
        require(_user != address(0), "Invalid address");
        
        // If there's a pending request, remove it
        if (pendingRequests[_user].exists) {
            delete pendingRequests[_user];
            _removePendingRequest(_user);
        }
        
        userRoles[_user] = _role;
        registeredUsers[_user] = true;
        
        emit UserRegistered(_user, _role);
        emit RoleAssigned(_user, _role);
    }

    /**
     * @notice Internal function to remove address from pending requests array
     */
    function _removePendingRequest(address _requester) internal {
        for (uint256 i = 0; i < pendingRequestAddresses.length; i++) {
            if (pendingRequestAddresses[i] == _requester) {
                pendingRequestAddresses[i] = pendingRequestAddresses[pendingRequestAddresses.length - 1];
                pendingRequestAddresses.pop();
                break;
            }
        }
    }

    /**
     * @notice Register a new product (Manufacturer only)
     * @param _productName Name of the product
     * @param _description Product description
     * @return productId The unique ID of the registered product
     */
    function registerProduct(
        string memory _productName,
        string memory _description
    ) external onlyManufacturer returns (uint256) {
        require(bytes(_productName).length > 0, "Product name cannot be empty");
        
        productCount++;
        uint256 newProductId = productCount;
        
        products[newProductId] = Product({
            productId: newProductId,
            productName: _productName,
            description: _description,
            currentOwner: msg.sender,
            status: ProductStatus.Manufactured,
            timestamp: block.timestamp,
            manufacturer: msg.sender
        });

        // Add initial history entry
        productHistory[newProductId].push(TransferHistory({
            timestamp: block.timestamp,
            from: address(0),
            to: msg.sender,
            status: ProductStatus.Manufactured,
            notes: "Product manufactured and registered"
        }));

        emit ProductRegistered(newProductId, _productName, msg.sender);
        
        return newProductId;
    }

    /**
     * @notice Transfer product ownership to another party
     * @param _productId ID of the product to transfer
     * @param _to Address of the new owner
     * @param _newStatus New status of the product
     * @param _notes Additional notes about the transfer
     */
    function transferProduct(
        uint256 _productId,
        address _to,
        ProductStatus _newStatus,
        string memory _notes
    ) external validProduct(_productId) {
        Product storage product = products[_productId];
        
        require(product.currentOwner == msg.sender, "Only current owner can transfer");
        require(_to != address(0), "Invalid recipient address");
        require(registeredUsers[_to], "Recipient must be registered");
        require(_to != msg.sender, "Cannot transfer to yourself");
        
        // Validate status transition based on role
        Role senderRole = userRoles[msg.sender];
        Role recipientRole = userRoles[_to];
        
        if (senderRole == Role.Manufacturer) {
            require(
                recipientRole == Role.Distributor,
                "Manufacturer can only transfer to Distributor"
            );
            require(
                _newStatus == ProductStatus.InTransit,
                "Status must be InTransit when transferring from Manufacturer"
            );
        } else if (senderRole == Role.Distributor) {
            require(
                recipientRole == Role.Retailer,
                "Distributor can only transfer to Retailer"
            );
            require(
                _newStatus == ProductStatus.InTransit || _newStatus == ProductStatus.Delivered,
                "Invalid status transition"
            );
        } else if (senderRole == Role.Retailer) {
            require(
                recipientRole == Role.Customer,
                "Retailer can only transfer to Customer"
            );
            require(
                _newStatus == ProductStatus.Sold,
                "Status must be Sold when transferring from Retailer"
            );
        } else {
            revert("Invalid role for transfer");
        }

        // Record transfer history
        productHistory[_productId].push(TransferHistory({
            timestamp: block.timestamp,
            from: product.currentOwner,
            to: _to,
            status: _newStatus,
            notes: _notes
        }));

        // Update product
        product.currentOwner = _to;
        product.status = _newStatus;

        emit ProductTransferred(_productId, msg.sender, _to, _newStatus);
    }

    /**
     * @notice Get product details
     * @param _productId ID of the product
     * @return Product struct containing all product information
     */
    function getProduct(uint256 _productId)
        external
        view
        validProduct(_productId)
        returns (Product memory)
    {
        return products[_productId];
    }

    /**
     * @notice Get complete transfer history of a product
     * @param _productId ID of the product
     * @return Array of TransferHistory entries
     */
    function getProductHistory(uint256 _productId)
        external
        view
        validProduct(_productId)
        returns (TransferHistory[] memory)
    {
        return productHistory[_productId];
    }

    /**
     * @notice Get user role
     * @param _user Address of the user
     * @return Role of the user
     */
    function getUserRole(address _user) external view returns (Role) {
        return userRoles[_user];
    }

    /**
     * @notice Check if user is registered
     * @param _user Address of the user
     * @return bool True if user is registered
     */
    function isUserRegistered(address _user) external view returns (bool) {
        return registeredUsers[_user];
    }

    /**
     * @notice Get total number of products
     * @return uint256 Total product count
     */
    function getProductCount() external view returns (uint256) {
        return productCount;
    }

    /**
     * @notice Get all pending registration requests
     * @return Array of addresses with pending requests
     */
    function getPendingRequestAddresses() external view returns (address[] memory) {
        return pendingRequestAddresses;
    }

    /**
     * @notice Get registration request details
     * @param _requester Address of the requester
     * @return RegistrationRequest struct
     */
    function getRegistrationRequest(address _requester) 
        external 
        view 
        returns (RegistrationRequest memory) 
    {
        return pendingRequests[_requester];
    }

    /**
     * @notice Get number of pending requests
     * @return uint256 Number of pending requests
     */
    function getPendingRequestCount() external view returns (uint256) {
        return pendingRequestAddresses.length;
    }
}

