import {
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
} from 'node:crypto';

import { promisify } from 'node:util';

const scrypt = promisify(scryptCallback);

const SCRYPT_COST = 32768;
const SCRYPT_BLOCK_SIZE = 8;
const SCRYPT_PARALLELIZATION = 1;

const PASSWORD_KEY_LENGTH = 64;

const SCRYPT_OPTIONS = {
  N: SCRYPT_COST,
  r: SCRYPT_BLOCK_SIZE,
  p: SCRYPT_PARALLELIZATION,
  maxmem: 64 * 1024 * 1024,
};

/**
 * Memvalidasi aturan dasar password Admin.
 *
 * Password minimal 12 karakter dan maksimal
 * 128 karakter.
 */
export function validateAdminPassword(password) {
  if (typeof password !== 'string') {
    throw new Error('Password harus berupa teks.');
  }

  if (password.length < 12) {
    throw new Error(
      'Password Admin harus memiliki minimal 12 karakter.',
    );
  }

  if (password.length > 128) {
    throw new Error(
      'Password Admin maksimal 128 karakter.',
    );
  }
}

/**
 * Menghasilkan hash password menggunakan scrypt.
 *
 * Format penyimpanan:
 * scrypt$N$r$p$salt$key
 *
 * Password asli tidak disimpan ke database.
 */
export async function hashPassword(password) {
  validateAdminPassword(password);

  const salt = randomBytes(16);

  const derivedKey = await scrypt(
    password,
    salt,
    PASSWORD_KEY_LENGTH,
    SCRYPT_OPTIONS,
  );

  return [
    'scrypt',
    SCRYPT_COST,
    SCRYPT_BLOCK_SIZE,
    SCRYPT_PARALLELIZATION,
    salt.toString('base64url'),
    Buffer.from(derivedKey).toString('base64url'),
  ].join('$');
}

/**
 * Memeriksa password dengan hash yang tersimpan.
 *
 * Mengembalikan false apabila password atau format
 * hash tidak valid.
 */
export async function verifyPassword(password, storedHash) {
  if (
    typeof password !== 'string' ||
    password.length === 0 ||
    password.length > 128 ||
    typeof storedHash !== 'string'
  ) {
    return false;
  }

  const parts = storedHash.split('$');

  if (parts.length !== 6) {
    return false;
  }

  const [
    algorithm,
    cost,
    blockSize,
    parallelization,
    encodedSalt,
    encodedKey,
  ] = parts;

  if (
    algorithm !== 'scrypt' ||
    Number(cost) !== SCRYPT_COST ||
    Number(blockSize) !== SCRYPT_BLOCK_SIZE ||
    Number(parallelization) !== SCRYPT_PARALLELIZATION
  ) {
    return false;
  }

  let salt;
  let expectedKey;

  try {
    salt = Buffer.from(encodedSalt, 'base64url');
    expectedKey = Buffer.from(encodedKey, 'base64url');
  } catch {
    return false;
  }

  if (
    salt.length !== 16 ||
    expectedKey.length !== PASSWORD_KEY_LENGTH
  ) {
    return false;
  }

  try {
    const actualKey = await scrypt(
      password,
      salt,
      PASSWORD_KEY_LENGTH,
      SCRYPT_OPTIONS,
    );

    return timingSafeEqual(
      Buffer.from(actualKey),
      expectedKey,
    );
  } catch {
    return false;
  }
}