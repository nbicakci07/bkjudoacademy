/**
 * Password Security & Rate Limiting Utility
 * Uses Web Crypto API (SubtleCrypto) with PBKDF2 (100,000 rounds) & dynamic random salt (v2).
 * Retains backward compatibility for existing legacy hashes during transparent transition.
 */

const LEGACY_SALT = 'BK_JUDO_ACADEMY_SECURE_SALT_2026';
const STORAGE_KEY = 'bk_judo_login_security_lockout';
const MAX_FAILED_ATTEMPTS = 3; // 3 failed attempts triggers lockout
const BASE_LOCK_DURATION_SECONDS = 30; // 30 seconds wait for 1st lockout

export interface LoginSecurityState {
  failedAttempts: number;
  lockUntil: number; // timestamp in ms
  lastFailedAt: number;
  totalLockouts: number;
}

/**
 * Gets current login security and lockout status
 */
export function getLoginSecurityState(): LoginSecurityState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { failedAttempts: 0, lockUntil: 0, lastFailedAt: 0, totalLockouts: 0 };
    const parsed = JSON.parse(raw);
    return {
      failedAttempts: Number(parsed.failedAttempts) || 0,
      lockUntil: Number(parsed.lockUntil) || 0,
      lastFailedAt: Number(parsed.lastFailedAt) || 0,
      totalLockouts: Number(parsed.totalLockouts) || 0,
    };
  } catch {
    return { failedAttempts: 0, lockUntil: 0, lastFailedAt: 0, totalLockouts: 0 };
  }
}

/**
 * Returns remaining lockout time in seconds, or 0 if not locked.
 */
export function getRemainingLockSeconds(): number {
  const current = getLoginSecurityState();
  const now = Date.now();
  if (current.lockUntil > now) {
    return Math.ceil((current.lockUntil - now) / 1000);
  }
  return 0;
}

/**
 * Records a failed login attempt and applies exponential/step backoff when limit exceeded.
 */
export function recordFailedLoginAttempt(): {
  isLocked: boolean;
  failedAttempts: number;
  remainingLockSeconds: number;
  remainingAttemptsBeforeLock: number;
} {
  const current = getLoginSecurityState();
  const now = Date.now();

  // If last failure was more than 15 minutes ago and not currently locked, reset counter
  if (current.lockUntil <= now && now - current.lastFailedAt > 15 * 60 * 1000) {
    current.failedAttempts = 0;
  }

  current.failedAttempts += 1;
  current.lastFailedAt = now;

  let isLocked = false;
  let remainingLockSeconds = 0;

  if (current.failedAttempts >= MAX_FAILED_ATTEMPTS) {
    current.totalLockouts = (current.totalLockouts || 0) + 1;
    // Step lock duration:
    // 1st lockout (3 failures) = 30s
    // 2nd lockout (4 failures) = 60s
    // 3rd lockout (5 failures) = 120s
    // 4th+ lockout = 300s (5 dk)
    const extraFailures = current.failedAttempts - MAX_FAILED_ATTEMPTS;
    let lockSeconds = BASE_LOCK_DURATION_SECONDS;
    if (extraFailures === 1) lockSeconds = 60;
    else if (extraFailures === 2) lockSeconds = 120;
    else if (extraFailures >= 3) lockSeconds = 300;

    const lockDurationMs = lockSeconds * 1000;
    current.lockUntil = now + lockDurationMs;
    isLocked = true;
    remainingLockSeconds = lockSeconds;
  }

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
  } catch (e) {
    console.error('Failed to save login security state', e);
  }

  const remainingAttemptsBeforeLock = Math.max(0, MAX_FAILED_ATTEMPTS - current.failedAttempts);

  return {
    isLocked,
    failedAttempts: current.failedAttempts,
    remainingLockSeconds,
    remainingAttemptsBeforeLock,
  };
}

/**
 * Clears lockout and resets failed attempts upon successful login.
 */
export function clearLoginAttempts(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (e) {
    console.error('Failed to clear login security state', e);
  }
}

/**
 * Computes a secure hash of a plain text password with a unique, cryptographically random salt (v2).
 * Output format: v2$pbkdf2$<salt_hex>$<hash_hex>
 */
export async function hashPassword(plainText: string): Promise<string> {
  if (!plainText) return '';
  
  if (typeof crypto !== 'undefined' && crypto.getRandomValues && crypto.subtle) {
    try {
      // 1. Generate 16 bytes (128-bit) unique cryptographic salt
      const saltBytes = new Uint8Array(16);
      crypto.getRandomValues(saltBytes);
      const saltHex = Array.from(saltBytes)
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');

      // 2. Import plain text password as key material
      const enc = new TextEncoder();
      const keyMaterial = await crypto.subtle.importKey(
        'raw',
        enc.encode(plainText),
        { name: 'PBKDF2' },
        false,
        ['deriveBits']
      );

      // 3. Derive 256-bit PBKDF2-SHA256 key with 100,000 iterations
      const derivedBits = await crypto.subtle.deriveBits(
        {
          name: 'PBKDF2',
          salt: saltBytes,
          iterations: 100000,
          hash: 'SHA-256',
        },
        keyMaterial,
        256
      );

      const hashHex = Array.from(new Uint8Array(derivedBits))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');

      return `v2$pbkdf2$${saltHex}$${hashHex}`;
    } catch (e) {
      console.warn('PBKDF2 subtle crypto derive error, falling back to secure SHA-256:', e);
    }
  }

  // Fallback if subtle crypto getRandomValues is unavailable
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const textBuffer = new TextEncoder().encode(plainText + LEGACY_SALT);
    const hashBuffer = await crypto.subtle.digest('SHA-256', textBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  return plainText;
}

/**
 * Verifies a plain text password against a stored hash (supports v2 PBKDF2 with dynamic salt, legacy v1 SHA-256 with static salt, or plain text).
 */
export async function verifyPassword(plainText: string, storedHashOrPlain: string): Promise<boolean> {
  if (!plainText || !storedHashOrPlain) return false;

  // 1. Check modern v2 PBKDF2 format (v2$pbkdf2$<salt>$<hash>)
  if (storedHashOrPlain.startsWith('v2$pbkdf2$')) {
    const parts = storedHashOrPlain.split('$');
    if (parts.length === 4 && typeof crypto !== 'undefined' && crypto.subtle) {
      const [, , saltHex, expectedHashHex] = parts;
      try {
        const saltMatch = saltHex.match(/.{1,2}/g);
        if (saltMatch) {
          const saltBytes = new Uint8Array(saltMatch.map((byte) => parseInt(byte, 16)));
          const enc = new TextEncoder();
          const keyMaterial = await crypto.subtle.importKey(
            'raw',
            enc.encode(plainText),
            { name: 'PBKDF2' },
            false,
            ['deriveBits']
          );

          const derivedBits = await crypto.subtle.deriveBits(
            {
              name: 'PBKDF2',
              salt: saltBytes,
              iterations: 100000,
              hash: 'SHA-256',
            },
            keyMaterial,
            256
          );

          const computedHex = Array.from(new Uint8Array(derivedBits))
            .map((b) => b.toString(16).padStart(2, '0'))
            .join('');

          if (computedHex === expectedHashHex) return true;
        }
      } catch (err) {
        console.warn('Client PBKDF2 verification warning:', err);
      }
    }
  }

  // 2. Legacy v1 SHA-256 + static salt comparison (backward compatibility)
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    try {
      const textBuffer = new TextEncoder().encode(plainText + LEGACY_SALT);
      const hashBuffer = await crypto.subtle.digest('SHA-256', textBuffer);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      const legacyHash = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
      if (legacyHash === storedHashOrPlain) return true;
    } catch {}
  }

  // 3. Legacy plain comparison for transition compatibility
  if (plainText === storedHashOrPlain) return true;

  return false;
}

