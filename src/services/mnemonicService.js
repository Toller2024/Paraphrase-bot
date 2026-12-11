// src/services/mnemonicService.js
import * as bip39 from 'bip39';

/**
 * Generates a cryptographically random BIP-39 mnemonic.
 * 12 words use 128 bits (16 bytes); 24 words use 256 bits (32 bytes).
 */
export function createMnemonic(wordCount = 12) {
  if (wordCount !== 12 && wordCount !== 24) {
    throw new Error('Word count must be 12 or 24.');
  }

  const cryptoProvider = globalThis.crypto;
  if (!cryptoProvider || typeof cryptoProvider.getRandomValues !== 'function') {
    throw new Error('Secure random number generation is unavailable in this browser. Open the site over HTTPS and try again.');
  }

  const entropy = new Uint8Array(wordCount === 12 ? 16 : 32);
  cryptoProvider.getRandomValues(entropy);

  const entropyHex = Array.from(entropy, (byte) =>
    byte.toString(16).padStart(2, '0')
  ).join('');

  if (!/^(?:[0-9a-f]{32}|[0-9a-f]{64})$/.test(entropyHex)) {
    throw new Error('Secure entropy generation failed. Please try again.');
  }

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
    .replace(/\\s+/g, ' ');

  const valid = bip39.validateMnemonic(normalizedPhrase);

  return {
    valid,
    normalizedPhrase,
    error: valid ? null : 'Invalid recovery phrase.'
  };
}
