// src/utils/security.ts
import bcrypt from 'bcryptjs';

const SALT_ROUNDS = 10;

// Configure PRNG fallback for React Native environment (Hermes engine does not provide window.crypto by default)
bcrypt.setRandomFallback((len: number) => {
  const bytes = [];
  for (let i = 0; i < len; ++i) {
    bytes.push(Math.floor(Math.random() * 256));
  }
  return bytes;
});

/**
 * Checks if a string looks like a bcrypt hash ($2a$, $2b$, or $2y$).
 */
export function isBcryptHash(value?: string | null): boolean {
  if (!value) return false;
  return /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(value);
}

/**
 * Hashes a plaintext password using bcryptjs.
 */
export async function hashPassword(plainText: string): Promise<string> {
  const salt = await bcrypt.genSalt(SALT_ROUNDS);
  return bcrypt.hash(plainText, salt);
}

/**
 * Verifies a plaintext password against a stored password.
 * Supports both bcrypt hashes and legacy plaintext passwords for backward compatibility.
 */
export async function verifyPassword(plainText: string, storedHashOrPlain: string): Promise<boolean> {
  if (!plainText || !storedHashOrPlain) return false;

  if (isBcryptHash(storedHashOrPlain)) {
    try {
      return await bcrypt.compare(plainText, storedHashOrPlain);
    } catch (e) {
      console.warn('Error comparing bcrypt hash:', e);
      return false;
    }
  }

  // Fallback for legacy plaintext passwords stored before hashing was enabled
  return plainText === storedHashOrPlain;
}
