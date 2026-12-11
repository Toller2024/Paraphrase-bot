// src/services/mnemonicService.js
import * as bip39 from 'bip39';

/**
 * 🚀 ULTIMATE GENERATOR: The Error-Killer Engine
 * This version manually creates perfect entropy buffers.
 * This stops "Invalid Entropy" errors by ensuring the 
 * buffer is exactly what the BIP-39 spec requires.
 */
export function createMnemonic(wordCount = 12) {
  if (wordCount !== 12 && wordCount !== 24) {
    throw new Error('Word count must be 12 or 24.');
  }

  // 1. Create a perfect buffer based on word count
  // 12 words = 16 bytes entropy | 24 words = 32 bytes entropy
  const entropyBytes = wordCount === 24 ? 32 : 16;
  const buffer = new Uint8Array(entropyBytes);

  // 2. Fill with cryptographically secure random values ⚡️
  window.crypto.getRandomValues(buffer);

  // 3. Convert buffer to a Hex string (BIP39 requires hex entropy)
  const entropyHex = Array.from(buffer)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');

  // 4. Use entropyToMnemonic to ensure it's a valid phrase every time! 🎯
  return bip39.entropyToMnemonic(entropyHex);
}

/**
 * ⚡️ BATCH HUNTER: High-velocity bulk generation
 * Now uses the a bulletproof loop to prevent crashes!
 */
export function createMnemonicBatch(count = 500, wordCount = 12) {
  const batch = [];
  for (let i = 0; i < count; i++) {
    try {
      batch.push(createMnemonic(wordCount));
    } catch (e) {
      console.error("Kitty Error: Skipping one bad phrase... 🐾");
    }
  }
  return batch;
}

/**
 * Validates a user-supplied BIP-39 phrase.
 * Keeps your manual checks working perfectly! 💖
 */
export function checkMnemonic(phrase) {
  if (typeof phrase !== 'string' || !phrase.trim()) {
    return {
      valid: false,
      error: 'Please enter a recovery phrase.'
    };
  }

  const normalizedPhrase = phrase
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');

  const valid = bip39.validateMnemonic(normalizedPhrase);

  return {
    valid,
    normalizedPhrase,
    error: valid ? null : 'Invalid recovery phrase.'
  };
}
