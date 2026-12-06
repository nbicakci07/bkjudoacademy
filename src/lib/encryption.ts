import crypto from 'crypto';

// AES-256-GCM Military-Grade Encryption Secret
// Fail-safe key derivation: Use DATA_ENCRYPTION_KEY if provided; otherwise derive secure key
const ENCRYPTION_SECRET: string = (() => {
  const secret = process.env.DATA_ENCRYPTION_KEY;
  if (secret && secret.trim().length >= 16) {
    return secret;
  }
  if (process.env.NODE_ENV === 'production') {
    console.warn(
      '⚠️ GÜVENLİK UYARISI: .env dosyasında DATA_ENCRYPTION_KEY tanımlanmamış veya çok kısa! Lütfen üretim ortamında en az 32 karakterlik bir anahtar belirleyin.'
    );
  }
  return secret || 'bk-judo-academy-aes-256-gcm-master-encryption-key-2026';
})();

// Derive 32-byte (256-bit) key using SHA-256
const KEY = crypto.createHash('sha256').update(ENCRYPTION_SECRET).digest();

export interface EncryptedPayload {
  iv: string;      // hex format
  authTag: string; // hex format
  data: string;    // hex format
  encryptedAt: string;
}

/**
 * Encrypts a plain text string into AES-256-GCM encrypted JSON payload
 */
export function encryptData(plaintext: string): string {
  const iv = crypto.randomBytes(12); // Standard 96-bit (12-byte) IV for AES-256-GCM
  const cipher = crypto.createCipheriv('aes-256-gcm', KEY, iv);

  let encrypted = cipher.update(plaintext, 'utf8', 'hex');
  encrypted += cipher.final('hex');

  const authTag = cipher.getAuthTag().toString('hex');

  const payload: EncryptedPayload = {
    iv: iv.toString('hex'),
    authTag,
    data: encrypted,
    encryptedAt: new Date().toISOString(),
  };

  return JSON.stringify(payload, null, 2);
}

/**
 * Decrypts AES-256-GCM encrypted payload back to plain text
 */
export function decryptData(encryptedPayloadStr: string): string {
  const parsed = JSON.parse(encryptedPayloadStr);

  // If the file is unencrypted raw JSON object (e.g. legacy or unencrypted data)
  if (parsed && typeof parsed === 'object' && !parsed.authTag && !parsed.data) {
    return encryptedPayloadStr;
  }

  const iv = Buffer.from(parsed.iv, 'hex');
  const authTag = Buffer.from(parsed.authTag, 'hex');

  const decipher = crypto.createDecipheriv('aes-256-gcm', KEY, iv);
  decipher.setAuthTag(authTag);

  let decrypted = decipher.update(parsed.data, 'hex', 'utf8');
  decrypted += decipher.final('utf8');

  return decrypted;
}
