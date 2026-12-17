/**
 * Cryptographic helpers for encrypting secret environment values at rest.
 *
 * TODO(code0): Implement AES-256-GCM encryption/decryption using Node's `node:crypto`
 * and `env.ENCRYPTION_KEY` (32-byte hex key).
 * Format recommendation: `${ivHex}:${authTagHex}:${ciphertextHex}`.
 */

/**
 * Encrypt a plaintext secret value for storage.
 * @param {string} plaintext
 * @returns {string}
 */
export function encryptSecret(plaintext) {
  // TODO(code0): Replace passthrough with AES-256-GCM encryption.
  return plaintext;
}

/**
 * Decrypt a stored secret value for authorized reveal/export.
 * @param {string} payload
 * @returns {string}
 */
export function decryptSecret(payload) {
  // TODO(code0): Replace passthrough with AES-256-GCM decryption.
  return payload;
}
