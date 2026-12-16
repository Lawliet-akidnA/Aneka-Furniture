
import { createHash, randomBytes } from 'node:crypto';

import {
  findAdminByEmail,
  createAdminSession,
  findActiveAdminSession,
  revokeAdminSession,
} from '../repositories/admin-auth.repository.js';

import { assertAllowedFields } from '../utils/request.validator.js';
import { verifyPassword } from '../utils/password.util.js';

const SESSION_TTL_HOURS = 8;

const DUMMY_PASSWORD_HASH =
  'scrypt$32768$8$1$j00ccqk-awXYwfCnSy6dYw$AhB-toQP6LlXVRCc6A8A0gv4Vx9QYN2_oAYLefz9TRZD4DffNitee1WuJnI9bhY0N24C6XIDqFGtztVvBZ8eGw';

/**
 * Membuat HTTP error.
 */
function createHttpError(message, statusCode) {
  const error = new Error(message);
  error.statusCode = statusCode;

  return error;
}

/**
 * Menormalisasi email.
 */
function normalizeEmail(email) {
  if (typeof email !== 'string') {
    return null;
  }

  const normalizedEmail = email.trim().toLowerCase();

  if (
    normalizedEmail.length === 0 ||
    normalizedEmail.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
  ) {
    return null;
  }

  return normalizedEmail;
}

/**
 * Menghasilkan hash SHA-256 dari token sesi.
 */
export function hashSessionToken(token) {
  return createHash('sha256')
    .update(token)
    .digest('hex');
}

/**
 * Proses login Admin.
 *
 * Token asli hanya dikembalikan secara internal
 * kepada controller agar dapat dipasang sebagai cookie.
 */
export async function loginAdmin(payload) {
  assertAllowedFields(
    payload,
    ['email', 'password'],
    'Data login',
  );

  const email = normalizeEmail(payload.email);
  const password = payload.password;

  if (
    !email ||
    typeof password !== 'string' ||
    password.length === 0 ||
    password.length > 128
  ) {
    throw createHttpError(
      'Email atau password tidak valid.',
      401,
    );
  }

  const admin = await findAdminByEmail(email);

  /**
   * Tetap menjalankan verifikasi password jika email
   * tidak ditemukan untuk mengurangi perbedaan waktu respons.
   */
  const passwordHash = admin
    ? admin.password_hash
    : DUMMY_PASSWORD_HASH;

  const passwordMatches = await verifyPassword(
    password,
    passwordHash,
  );

  if (
    !admin ||
    !passwordMatches ||
    !admin.is_active
  ) {
    throw createHttpError(
      'Email atau password tidak sesuai.',
      401,
    );
  }

  const token = randomBytes(32).toString('base64url');

  const tokenHash = hashSessionToken(token);

  const expiresAt = new Date(
    Date.now() + SESSION_TTL_HOURS * 60 * 60 * 1000,
  );

  await createAdminSession(
    admin.id,
    tokenHash,
    expiresAt,
  );

  return {
    token,
    expires_at: expiresAt.toISOString(),
    admin: {
      id: admin.id,
      full_name: admin.full_name,
      email: admin.email,
    },
  };
}

/**
 * Memvalidasi token sesi Admin.
 *
 * Mengembalikan null jika sesi tidak valid.
 */
export async function authenticateAdminToken(token) {
  if (
    typeof token !== 'string' ||
    !/^[A-Za-z0-9_-]{43}$/.test(token)
  ) {
    return null;
  }

  const tokenHash = hashSessionToken(token);

  const session = await findActiveAdminSession(tokenHash);

  if (!session) {
    return null;
  }

  return {
    tokenHash,
    admin: {
      id: session.admin_id,
      full_name: session.full_name,
      email: session.email,
    },
  };
}

/**
 * Logout Admin dengan mencabut sesi.
 */
export async function logoutAdmin(tokenHash) {
  if (
    typeof tokenHash !== 'string' ||
    !/^[a-f0-9]{64}$/.test(tokenHash)
  ) {
    throw createHttpError(
      'Sesi login tidak valid.',
      401,
    );
  }

  return revokeAdminSession(tokenHash);
}
