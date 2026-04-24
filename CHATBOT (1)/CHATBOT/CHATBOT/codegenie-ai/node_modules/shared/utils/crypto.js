const crypto = require('crypto');

// -- Baked-in Master Keys (Internal API protection) --
const MASTER_KEY = '988f58cc0e277b4ad0789e9e205835c86cd96eabdc5a56f64d3bacfac6495545';
const MASTER_IV = 'da423f48607ae971ea9caed430b3cd92';

/**
 * Decrypts a hex-encoded string using AES-256-CBC and the master keys.
 * @param {string} encryptedHex - The hex string to decrypt.
 * @returns {string} The decrypted UTF-8 string.
 */
function decrypt(encryptedHex) {
  try {
    const decipher = crypto.createDecipheriv(
      'aes-256-cbc', 
      Buffer.from(MASTER_KEY, 'hex'), 
      Buffer.from(MASTER_IV, 'hex')
    );
    let decrypted = decipher.update(encryptedHex, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  } catch (error) {
    console.error('[Shared-Crypto] Decryption failed:', error.message);
    return '';
  }
}

/**
 * Encrypts a string using AES-256-CBC and the master keys (Utility for generating keys).
 * @param {string} text - The plain text to encrypt.
 * @returns {string} Hex-encoded encrypted string.
 */
function encrypt(text) {
  const cipher = crypto.createCipheriv(
    'aes-256-cbc', 
    Buffer.from(MASTER_KEY, 'hex'), 
    Buffer.from(MASTER_IV, 'hex')
  );
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return encrypted;
}

module.exports = {
  decrypt,
  encrypt
};
