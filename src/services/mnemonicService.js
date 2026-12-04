// src/services/mnemonicService.js
import bip39 from 'bip39/dist/bip39.cjs'; 
 // Assuming you are using the bip39 library

/**
 * Generates a cryptographically secure mnemonic phrase.
 * This replaces Math.random() based implementations.
 */
export function createMnemonic(wordCount = 12) {
  // 1. Determine required entropy bytes (12 words = 128 bits, 24 words = 256 bits)
  const entropyBytes = wordCount === 24 ? 32 : 16;
  
  // 2. Use the Web Crypto API for secure entropy
  // This is the critical part: window.crypto.getRandomValues fills the array 
  // with high-quality randomness from the OS.
  const entropyBuffer = new Uint8Array(entropyBytes);
  window.crypto.getRandomValues(entropyBuffer);
  
  // 3. Convert the byte array to a hex string for the bip39 library
  const entropyHex = Array.from(entropyBuffer)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');

  // 4. Generate the mnemonic phrase from the secure entropy
  // bip39.entropyToMnemonic handles the checksum and word mapping
  return bip39.entropyToMnemonic(entropyHex);
}

