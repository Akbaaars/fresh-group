import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

const HASH_PREFIX = 'scrypt';
const SALT_BYTES = 16;
const KEY_LENGTH = 64;
const SCRYPT_OPTIONS = { N: 16_384, r: 8, p: 1 } as const;

// Salt & derived dummy digest untuk menjaga waktu respons login tetap konsisten
// saat akun tidak ditemukan atau belum memiliki kata sandi.
const DUMMY_SALT = Buffer.from('0123456789abcdef0123456789abcdef', 'hex');
const DUMMY_HASH = scryptSync(
  'fresh-swalayan-dummy-password',
  DUMMY_SALT,
  KEY_LENGTH,
  SCRYPT_OPTIONS,
);

/**
 * Menghasilkan hash kata sandi menggunakan scrypt dengan salt acak 16 byte.
 * Format: scrypt$<saltHex>$<derivedKeyHex>
 */
export function hashPassword(password: string): string {
  const salt = randomBytes(SALT_BYTES);
  const derived = scryptSync(password, salt, KEY_LENGTH, SCRYPT_OPTIONS);
  return `${HASH_PREFIX}$${salt.toString('hex')}$${derived.toString('hex')}`;
}

/**
 * Memverifikasi kecocokan kata sandi terhadap hash scrypt secara timing-safe.
 */
export function verifyPassword(password: string, storedHash: string | null | undefined): boolean {
  if (!storedHash) {
    const candidate = scryptSync(password, DUMMY_SALT, KEY_LENGTH, SCRYPT_OPTIONS);
    timingSafeEqual(candidate, DUMMY_HASH);
    return false;
  }

  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== HASH_PREFIX) {
    const candidate = scryptSync(password, DUMMY_SALT, KEY_LENGTH, SCRYPT_OPTIONS);
    timingSafeEqual(candidate, DUMMY_HASH);
    return false;
  }

  const saltHex = parts[1];
  const expectedHex = parts[2];
  if (
    !saltHex ||
    !expectedHex ||
    !/^[0-9a-f]+$/i.test(saltHex) ||
    !/^[0-9a-f]+$/i.test(expectedHex)
  ) {
    const candidate = scryptSync(password, DUMMY_SALT, KEY_LENGTH, SCRYPT_OPTIONS);
    timingSafeEqual(candidate, DUMMY_HASH);
    return false;
  }

  const salt = Buffer.from(saltHex, 'hex');
  const expected = Buffer.from(expectedHex, 'hex');
  if (salt.length === 0 || expected.length !== KEY_LENGTH) {
    const candidate = scryptSync(password, DUMMY_SALT, KEY_LENGTH, SCRYPT_OPTIONS);
    timingSafeEqual(candidate, DUMMY_HASH);
    return false;
  }

  const actual = scryptSync(password, salt, KEY_LENGTH, SCRYPT_OPTIONS);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
