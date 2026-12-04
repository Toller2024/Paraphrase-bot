// src/services/mnemonicService.js
import bip39 from 'bip39/dist/bip39.cjs';

/**
 * Creates a cryptographically secure BIP-39 mnemonic.
 */
export function createMnemonic(wordCount = 12) {
  if (![12, 24].includes(wordCount)) {
    throw new Error('Word count must be 12 or 24.');
  }

  const entropyBytes = wordCount === 24 ? 32 : 16;
  const entropyBuffer = new Uint8Array(entropyBytes);

  window.crypto.getRandomValues(entropyBuffer);

  const entropyHex = Array.from(entropyBuffer)
    .map(byte => byte.toString(16).padStart(2, '0'))
    .join('');

  return bip39.entropyToMnemonic(entropyHex);
}

/**
 * Validates a user-supplied BIP-39 phrase.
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
