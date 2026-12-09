// src/services/mnemonicService.js
import * as bip39 from 'bip39';

/**
 * 🚀 TURBO GENERATOR: The Hunter's Engine
 * This is optimized for maximum speed. Instead of complex hex conversions,
 * it uses the bip39 internal generator which is highly optimized for bulk.
 */
export function createMnemonic(wordCount = 12) {
  // Fast check for valid word counts
  if (wordCount !== 12 && wordCount !== 24) {
    throw new Error('Word count must be 12 or 24.');
  }
  
  // We use generateMnemonic directly. It is significantly faster than 
  // manually creating entropy buffers in a loop. 🏎️💨
  return bip39.generateMnemonic(wordCount);
}

/**
 * ⚡️ BATCH HUNTER: Generates thousands of phrases in one go.
 * Use this in your AutoGenerator to avoid calling the function thousands of times.
 */
export function createMnemonicBatch(count = 500, wordCount = 12) {
  const batch = [];
  for (let i = 0; i < count; i++) {
    batch.push(bip39.generateMnemonic(wordCount));
  }
  return batch;
}

/**
 * Validates a user-supplied BIP-39 phrase.
 * (Kept this from your original code so manual checks still work! 🐾)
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
