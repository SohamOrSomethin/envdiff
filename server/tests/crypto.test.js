import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { encryptSecret, decryptSecret } from '../src/utils/crypto.js';
import { env } from '../src/config/env.js';

describe('AES-256-GCM Secret Crypto', () => {
  const validKey = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
  let originalEnvKey;

  beforeEach(() => {
    originalEnvKey = env.ENCRYPTION_KEY;
    env.ENCRYPTION_KEY = validKey;
  });

  afterEach(() => {
    env.ENCRYPTION_KEY = originalEnvKey;
  });

  it('encrypts and decrypts a secret with random 12-byte IVs', () => {
    const plaintext = 'demo_placeholder_super_secret';
    const cipher1 = encryptSecret(plaintext);
    const cipher2 = encryptSecret(plaintext);

    expect(cipher1).toMatch(/^enc:v1:[0-9a-f]{24}:[0-9a-f]{32}:[0-9a-f]+$/);
    expect(cipher1).not.toBe(cipher2);
    expect(decryptSecret(cipher1)).toBe(plaintext);
    expect(decryptSecret(cipher2)).toBe(plaintext);
  });

  it('fails cleanly when ENCRYPTION_KEY is missing or invalid', () => {
    env.ENCRYPTION_KEY = '';
    process.env.ENCRYPTION_KEY = '';

    expect(() => encryptSecret('abc')).toThrow(/ENCRYPTION_KEY must be a 64-character hex string/);

    env.ENCRYPTION_KEY = 'too-short';
    expect(() => encryptSecret('abc')).toThrow(/ENCRYPTION_KEY must be a 64-character hex string/);
  });

  it('fails cleanly when ciphertext or authTag is tampered', () => {
    const encrypted = encryptSecret('secret_value');
    const tampered = `${encrypted.slice(0, -2)}ff`;

    expect(() => decryptSecret(tampered)).toThrow(/Failed to decrypt secret value/);
  });
});
