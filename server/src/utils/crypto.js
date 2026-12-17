import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { ApiError } from './ApiError.js';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12;
const PREFIX = 'enc:v1:';

/**
 * Validate and return the 32-byte Buffer from ENCRYPTION_KEY.
 * Fails cleanly with a clear ApiError if missing or malformed.
 * @returns {Buffer}
 */
export function getEncryptionKey() {
  const hex = env.ENCRYPTION_KEY || process.env.ENCRYPTION_KEY || '';
  if (!/^[0-9a-fA-F]{64}$/.test(hex)) {
    throw new ApiError(
      500,
      'INVALID_ENCRYPTION_KEY',
      'ENCRYPTION_KEY must be a 64-character hex string (32 bytes) for AES-256-GCM'
    );
  }
  return Buffer.from(hex, 'hex');
}

/**
 * Encrypt a plaintext secret value using AES-256-GCM with a random 12-byte IV.
 * Output format: `enc:v1:<ivHex>:<authTagHex>:<ciphertextHex>`.
 * @param {string} plaintext
 * @returns {string}
 */
export function encryptSecret(plaintext) {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

  const encrypted = Buffer.concat([cipher.update(String(plaintext), 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return `${PREFIX}${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
}

/**
 * Decrypt an AES-256-GCM encrypted secret payload.
 * @param {string} payload
 * @returns {string}
 */
export function decryptSecret(payload) {
  if (typeof payload !== 'string' || !payload.startsWith(PREFIX)) {
    throw new ApiError(500, 'DECRYPTION_FAILED', 'Invalid encrypted secret payload format');
  }

  const key = getEncryptionKey();
  const parts = payload.slice(PREFIX.length).split(':');
  if (parts.length !== 3) {
    throw new ApiError(500, 'DECRYPTION_FAILED', 'Malformed encrypted secret payload');
  }

  const [ivHex, authTagHex, ciphertextHex] = parts;
  try {
    const iv = Buffer.from(ivHex, 'hex');
    const authTag = Buffer.from(authTagHex, 'hex');
    const ciphertext = Buffer.from(ciphertextHex, 'hex');

    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
    decipher.setAuthTag(authTag);

    const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
    return decrypted.toString('utf8');
  } catch {
    throw new ApiError(500, 'DECRYPTION_FAILED', 'Failed to decrypt secret value');
  }
}
