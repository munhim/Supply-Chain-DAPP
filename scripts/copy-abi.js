const fs = require('fs');
const path = require('path');

// Path to compiled contract ABI
const abiPath = path.join(__dirname, '../artifacts/contracts/Munhim_supplychain.sol/Munhim_supplychain.json');
const targetPath = path.join(__dirname, '../frontend/src/contract-abi.json');

try {
  if (fs.existsSync(abiPath)) {
    const contractData = JSON.parse(fs.readFileSync(abiPath, 'utf8'));
    const abi = contractData.abi;
    
    fs.writeFileSync(targetPath, JSON.stringify(abi, null, 2));
    console.log('✅ ABI copied to frontend/src/contract-abi.json');
    console.log('You can now import it in your React components:');
    console.log('import CONTRACT_ABI from "./contract-abi.json";');
  } else {
    console.log('❌ Contract ABI not found. Please compile the contract first:');
    console.log('npm run compile');
  }
} catch (error) {
  console.error('Error copying ABI:', error.message);
}

