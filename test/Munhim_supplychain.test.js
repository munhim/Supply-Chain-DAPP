const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("Munhim_supplychain", function () {
  let supplyChain;
  let owner;
  let manufacturer;
  let distributor;
  let retailer;
  let customer;
  let addr1, addr2;

  beforeEach(async function () {
    [owner, manufacturer, distributor, retailer, customer, addr1, addr2] = await ethers.getSigners();

    const MunhimSupplyChain = await ethers.getContractFactory("Munhim_supplychain");
    supplyChain = await MunhimSupplyChain.deploy();
    await supplyChain.waitForDeployment();

    // Register users
    await supplyChain.registerUser(manufacturer.address, 1); // Manufacturer
    await supplyChain.registerUser(distributor.address, 2); // Distributor
    await supplyChain.registerUser(retailer.address, 3); // Retailer
    await supplyChain.registerUser(customer.address, 4); // Customer
  });

  describe("User Registration", function () {
    it("Should register users with correct roles", async function () {
      expect(await supplyChain.isUserRegistered(manufacturer.address)).to.be.true;
      expect(await supplyChain.getUserRole(manufacturer.address)).to.equal(1);
    });

    it("Should not allow non-owner to register users", async function () {
      await expect(
        supplyChain.connect(addr1).registerUser(addr2.address, 1)
      ).to.be.revertedWith("Only owner can perform this action");
    });
  });

  describe("Product Registration", function () {
    it("Should register a new product", async function () {
      const tx = await supplyChain
        .connect(manufacturer)
        .registerProduct("Test Product", "Test Description");
      
      await expect(tx)
        .to.emit(supplyChain, "ProductRegistered")
        .withArgs(1, "Test Product", manufacturer.address);

      const product = await supplyChain.getProduct(1);
      expect(product.productName).to.equal("Test Product");
      expect(product.currentOwner).to.equal(manufacturer.address);
    });

    it("Should not allow non-manufacturer to register products", async function () {
      await expect(
        supplyChain.connect(distributor).registerProduct("Product", "Desc")
      ).to.be.revertedWith("Only manufacturer can perform this action");
    });
  });

  describe("Product Transfer", function () {
    beforeEach(async function () {
      await supplyChain
        .connect(manufacturer)
        .registerProduct("Test Product", "Test Description");
    });

    it("Should transfer product from Manufacturer to Distributor", async function () {
      const tx = await supplyChain
        .connect(manufacturer)
        .transferProduct(1, distributor.address, 1, "Transfer to distributor");

      await expect(tx)
        .to.emit(supplyChain, "ProductTransferred")
        .withArgs(1, manufacturer.address, distributor.address, 1);

      const product = await supplyChain.getProduct(1);
      expect(product.currentOwner).to.equal(distributor.address);
      expect(product.status).to.equal(1); // InTransit
    });

    it("Should not allow transfer to unregistered user", async function () {
      await expect(
        supplyChain
          .connect(manufacturer)
          .transferProduct(1, addr1.address, 1, "Transfer")
      ).to.be.revertedWith("Recipient must be registered");
    });
  });

  describe("Product History", function () {
    it("Should record transfer history", async function () {
      await supplyChain
        .connect(manufacturer)
        .registerProduct("Product", "Description");

      await supplyChain
        .connect(manufacturer)
        .transferProduct(1, distributor.address, 1, "Transfer");

      const history = await supplyChain.getProductHistory(1);
      expect(history.length).to.equal(2); // Initial + transfer
    });
  });
});

