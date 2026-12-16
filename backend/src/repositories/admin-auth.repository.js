import { pool } from '../config/database.js';

/**
 * Memastikan koneksi database tersedia.
 */
function getDatabasePool() {
  if (!pool) {
    const error = new Error(
      'Koneksi database belum dikonfigurasi.',
    );

    error.statusCode = 503;

    throw error;
  }

  return pool;
}

/**
 * Mengambil akun Admin berdasarkan email.
 */
export async function findAdminByEmail(email) {
  const db = getDatabasePool();

  const query = `
    SELECT
      id,
      full_name,
      email,
      password_hash,
      is_active,
      created_at,
      updated_at
    FROM admins
    WHERE LOWER(email) = $1
    LIMIT 1;
  `;

  const result = await db.query(query, [email]);

  return result.rows[0] ?? null;
}

/**
 * Membuat akun Admin.
 *
 * Fungsi ini digunakan oleh script administrasi,
 * bukan endpoint registrasi publik.
 */
export async function createAdmin(adminData) {
  const db = getDatabasePool();

  const {
    full_name,
    email,
    password_hash,
  } = adminData;

  const query = `
    INSERT INTO admins (
      full_name,
      email,
      password_hash
    )
    VALUES ($1, $2, $3)
    RETURNING
      id,
      full_name,
      email,
      is_active,
      created_at,
      updated_at;
  `;

  const values = [
    full_name,
    email,
    password_hash,
  ];

  const result = await db.query(query, values);

  return result.rows[0];
}

/**
 * Membuat sesi login Admin.
 *
 * Yang disimpan ke database hanya token_hash.
 * Token asli dikirim satu kali kepada klien saat login.
 */
export async function createAdminSession(
  adminId,
  tokenHash,
  expiresAt,
) {
  const db = getDatabasePool();

  // Membersihkan sesi yang sudah tidak berlaku.
  await db.query(`
    DELETE FROM admin_sessions
    WHERE
      expires_at <= NOW()
      OR revoked_at < NOW() - INTERVAL '30 days';
  `);

  const query = `
    INSERT INTO admin_sessions (
      admin_id,
      token_hash,
      expires_at
    )
    VALUES ($1, $2, $3)
    RETURNING
      id,
      admin_id,
      expires_at,
      created_at;
  `;

  const values = [
    adminId,
    tokenHash,
    expiresAt,
  ];

  const result = await db.query(query, values);

  return result.rows[0];
}

/**
 * Memeriksa sesi Admin yang masih aktif.
 *
 * Sesi harus:
 * - ditemukan berdasarkan token hash;
 * - belum kedaluwarsa;
 * - belum dicabut;
 * - dimiliki Admin yang masih aktif.
 */
export async function findActiveAdminSession(tokenHash) {
  const db = getDatabasePool();

  const query = `
    SELECT
      admin_sessions.id AS session_id,
      admin_sessions.admin_id,
      admins.full_name,
      admins.email
    FROM admin_sessions
    INNER JOIN admins
      ON admins.id = admin_sessions.admin_id
    WHERE
      admin_sessions.token_hash = $1
      AND admin_sessions.expires_at > NOW()
      AND admin_sessions.revoked_at IS NULL
      AND admins.is_active = TRUE
    LIMIT 1;
  `;

  const result = await db.query(query, [tokenHash]);

  return result.rows[0] ?? null;
}

/**
 * Mencabut sesi login Admin.
 */
export async function revokeAdminSession(tokenHash) {
  const db = getDatabasePool();

  const query = `
    UPDATE admin_sessions
    SET revoked_at = NOW()
    WHERE
      token_hash = $1
      AND revoked_at IS NULL
    RETURNING id;
  `;

  const result = await db.query(query, [tokenHash]);

  return result.rowCount > 0;
}