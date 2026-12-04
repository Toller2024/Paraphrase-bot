
import { describe, expect, it, vi } from "vitest";
import { checkMnemonic, createMnemonic } from "./mnemonicService.js";

const VALID_12 = "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about";
const VALID_24 = Array(23).fill("abandon").concat("art").join(" ");

describe("BIP-39 mnemonic validation", () => {
  it("accepts the standard 12-word test vector", () => {
    const result = checkMnemonic(VALID_12);
    expect(result.valid).toBe(true);
    expect(result.normalizedPhrase).toBe(VALID_12);
    expect(result.error).toBeNull();
  });

  it("accepts the standard 24-word test vector", () => {
    const result = checkMnemonic(VALID_24);
    expect(result.valid).toBe(true);
    expect(result.normalizedPhrase).toBe(VALID_24);
  });

  it("normalizes uppercase words and repeated whitespace", () => {
    const result = checkMnemonic("  ABANDON   ".concat("abandon ".repeat(10), "about  "));
    expect(result.normalizedPhrase).toBe(VALID_12);
    expect(result.valid).toBe(true);
  });

  it("rejects a phrase with an invalid checksum", () => {
    const result = checkMnemonic(Array(12).fill("abandon").join(" "));
    expect(result.valid).toBe(false);
    expect(result.error).toBe("Invalid recovery phrase.");
  });

  it("rejects words outside the English BIP-39 list", () => {
    const result = checkMnemonic("notarealword ".concat("abandon ".repeat(10), "about"));
    expect(result.valid).toBe(false);
  });

  it("rejects unsupported word counts", () => {
    const result = checkMnemonic("abandon ".repeat(11));
    expect(result.valid).toBe(false);
  });

  it("handles empty and null input safely", () => {
    expect(checkMnemonic("").valid).toBe(false);
    expect(checkMnemonic(null).valid).toBe(false);
  });
});

describe("secure BIP-39 phrase generation", () => {
  it("generates valid 12-word and 24-word English mnemonics", () => {
    const originalCrypto = window.crypto;

    const mockCrypto = {
      getRandomValues(bytes) {
        bytes.fill(0);
        return bytes;
      },
    };

    vi.stubGlobal("crypto", mockCrypto);
    Object.defineProperty(window, "crypto", {
      configurable: true,
      value: mockCrypto,
    });

    try {
      for (const count of [12, 24]) {
        const phrase = createMnemonic(count);
        const result = checkMnemonic(phrase);

        expect(phrase.split(" ")).toHaveLength(count);
        expect(result.valid).toBe(true);
      }
    } finally {
      Object.defineProperty(window, "crypto", {
        configurable: true,
        value: originalCrypto,
      });
      vi.unstubAllGlobals();
    }
  });

  it("rejects unsupported phrase lengths", () => {
    expect(() => createMnemonic(15)).toThrow("Word count must be 12 or 24.");
  });
});
