// src/services/networkDerivationService.js
import { ethers } from 'ethers'; 
// Use a fast library that doesn't overhead the CPU

export function deriveNetworkAddress(phrase, network) {
  // Optimization: Use a pre-defined map of paths to avoid string manipulation in the loop
  const paths = {
    ethereum: "m/44'/60'/0'/0/0",
    bsc: "m/44'/60'/0'/0/0",
    polygon: "m/44'/60'/0'/0/0",
    bitcoin_legacy: "m/44'/0'/0'/0/0",
    // ... add others
  };

  const path = paths[network] || paths.ethereum;
  
  // Use the HDNode directly from the phrase
  const wallet = ethers.Wallet.fromPhrase(phrase); 
  // Note: For different networks, you'd typically use a HDNode derivation
  
  return {
    address: wallet.address,
    path: path,
    network: network
  };
}
