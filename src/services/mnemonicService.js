// src/services/mnemonicService.js
import * as bip39 from 'bip39';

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
