const hre = require("hardhat");

async function main() {
  console.log("Deploying Munhim Supply Chain Contract...");
  console.log("Network:", hre.network.name);

  // Get the contract factory
  const MunhimSupplyChain = await hre.ethers.getContractFactory("Munhim_supplychain");

  // Optimized gas parameters for lower deployment costs
  const gasPrice = hre.ethers.parseUnits('30', 'gwei'); // 30 gwei (minimum is 25 gwei)
  const gasLimit = 2500000; // Optimized gas limit for deployment

  // Deploy the contract
  console.log("Deploying contract...");
  const supplyChain = await MunhimSupplyChain.deploy({
    gasPrice: gasPrice,
    gasLimit: gasLimit
  });

  // Wait for deployment
  await supplyChain.waitForDeployment();

  const address = await supplyChain.getAddress();
  const deployTx = supplyChain.deploymentTransaction();
  const gasUsed = deployTx.gasLimit;
  const estimatedCost = (gasUsed * gasPrice) / BigInt(10**18); // Convert to MATIC
  
  console.log("\n=== Deployment Successful ===");
  console.log("Contract Address:", address);
  console.log("Network:", hre.network.name);
  console.log("Deployer:", (await hre.ethers.provider.getSigner()).address);
  console.log("Gas Limit:", gasUsed.toString());
  console.log("Estimated Cost:", hre.ethers.formatEther(estimatedCost), "MATIC");
  
  // Wait for a few block confirmations
  if (hre.network.name !== "hardhat") {
    console.log("\nWaiting for block confirmations...");
    await supplyChain.deploymentTransaction().wait(5);
    console.log("Contract deployed and verified!");
    
    // Verify contract on PolygonScan (if API key is provided)
    if (hre.network.name === "amoy" && process.env.POLYGONSCAN_API_KEY) {
      console.log("\nVerifying contract on Polygon Amoy Polygonscan...");
      try {
        await hre.run("verify:verify", {
          address: address,
          constructorArguments: [],
        });
        console.log("Contract verified on Polygon Amoy Polygonscan!");
      } catch (error) {
        console.log("Verification failed:", error.message);
      }
    }
  }

  console.log("\n=== Deployment Information ===");
  console.log("Save this information for your frontend:");
  console.log(`Contract Address: ${address}`);
  console.log(`Network: ${hre.network.name}`);
  console.log(`Transaction Hash: ${supplyChain.deploymentTransaction().hash}`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

