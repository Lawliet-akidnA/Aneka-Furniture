
import pg from 'pg';
import { readFileSync } from 'node:fs';

import { env } from './env.js';

const { Pool } = pg;

/**
 * Kolom DATE (OID 1082) dikembalikan apa adanya sebagai "YYYY-MM-DD".
 * Tanpa ini node-postgres membuat objek Date pada tengah malam lokal,
 * sehingga di zona waktu Indonesia (UTC+7/8/9) tanggal bergeser satu hari.
 */
pg.types.setTypeParser(1082, (value) => value);

/**
 * Membuat konfigurasi SSL PostgreSQL.
 *
 * Keamanan:
 * - SSL tidak digunakan jika DATABASE_SSL=false.
 * - Verifikasi sertifikat selalu aktif.
 * - CA certificate khusus dapat diberikan melalui path.
 * - Tidak menggunakan rejectUnauthorized=false.
 */
function createDatabaseSslConfig() {
  if (!env.databaseSsl) {
    return false;
  }

  const sslConfig = {
    rejectUnauthorized: true,
  };

  /**
   * Jika layanan database menggunakan CA khusus,
   * baca sertifikat dari file yang ditentukan.
   */
  if (env.databaseSslCaPath) {
    let caCertificate;

    try {
      caCertificate = readFileSync(
        env.databaseSslCaPath,
        'utf8',
      );
    } catch {
      throw new Error(
        'Sertifikat CA PostgreSQL tidak dapat dibaca. Periksa DATABASE_SSL_CA_PATH.',
      );
    }

    if (
      !caCertificate.includes(
        '-----BEGIN CERTIFICATE-----',
      )
    ) {
      throw new Error(
        'File CA PostgreSQL bukan sertifikat PEM yang valid.',
      );
    }

    sslConfig.ca = caCertificate;
  }

  return sslConfig;
}

/**
 * Membuat connection pool PostgreSQL.
 *
 * Pool hanya dibuat apabila DATABASE_URL tersedia.
 */
export const pool = env.databaseUrl
  ? new Pool({
      connectionString: env.databaseUrl,

      ssl: createDatabaseSslConfig(),

      max: 10,

      idleTimeoutMillis: 30_000,

      connectionTimeoutMillis: 5_000,

      application_name: 'aneka-furniture-backend',
    })
  : null;

/**
 * Menangani error pada koneksi Pool yang sedang idle.
 *
 * Informasi kredensial dan connection string
 * tidak ditampilkan ke terminal.
 */
if (pool) {
  pool.on('error', (error) => {
    console.error(
      '[database] Idle client error:',
      {
        message: error.message,
        code: error.code ?? null,
      },
    );
  });
}

/**
 * Memeriksa koneksi PostgreSQL.
 *
 * Mengembalikan waktu database apabila berhasil.
 */
export async function checkDatabaseConnection() {
  if (!pool) {
    const error = new Error(
      'DATABASE_URL belum dikonfigurasi. Salin backend/.env.example menjadi backend/.env.',
    );

    error.statusCode = 503;
    throw error;
  }

  try {
    const result = await pool.query(
      'SELECT NOW() AS database_time',
    );

    return result.rows[0];
  } catch (error) {
    console.error(
      '[database] Connection check failed:',
      {
        message: error.message,
        code: error.code ?? null,
      },
    );

    throw error;
  }
}

/**
 * Menutup seluruh koneksi Pool.
 *
 * Digunakan ketika server dihentikan.
 */
export async function closeDatabasePool() {
  if (pool) {
    await pool.end();
  }
}
