
import 'dotenv/config';

import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Menentukan direktori Backend secara absolut.
 * Tidak bergantung pada direktori tempat terminal dijalankan.
 */
const currentDirectory = path.dirname(
  fileURLToPath(import.meta.url),
);

const backendRoot = path.resolve(
  currentDirectory,
  '../..',
);

/**
 * Memvalidasi nilai boolean environment.
 *
 * Nilai yang diterima:
 * true  -> true
 * false -> false
 *
 * Selain itu dianggap sebagai konfigurasi tidak valid.
 */
function readBooleanEnv(name, defaultValue) {
  const rawValue = process.env[name];

  if (
    rawValue === undefined ||
    rawValue.trim() === ''
  ) {
    return defaultValue;
  }

  const normalizedValue = rawValue
    .trim()
    .toLowerCase();

  if (normalizedValue === 'true') {
    return true;
  }

  if (normalizedValue === 'false') {
    return false;
  }

  throw new Error(
    `${name} harus bernilai true atau false.`,
  );
}

/**
 * Memvalidasi environment berupa bilangan bulat dengan batas minimum.
 */
function readIntegerEnv(name, defaultValue, minimum) {
  const rawValue = process.env[name]?.trim();

  if (!rawValue) {
    return defaultValue;
  }

  const value = Number(rawValue);

  if (!Number.isSafeInteger(value) || value < minimum) {
    throw new Error(
      `${name} harus berupa bilangan bulat minimal ${minimum}.`,
    );
  }

  return value;
}

/**
 * Memvalidasi PORT.
 */
function readPort() {
  const rawPort = (
    process.env.PORT ?? '3000'
  ).trim();

  if (!/^\d+$/.test(rawPort)) {
    throw new Error(
      'PORT harus berupa angka antara 1 sampai 65535.',
    );
  }

  const port = Number(rawPort);

  if (
    !Number.isSafeInteger(port) ||
    port < 1 ||
    port > 65535
  ) {
    throw new Error(
      'PORT harus berupa angka antara 1 sampai 65535.',
    );
  }

  return port;
}

/**
 * Memvalidasi DATABASE_URL.
 *
 * Skema URL harus PostgreSQL.
 * Parameter SSL pada connection string tidak diperbolehkan
 * karena pengaturan SSL dikelola melalui environment.
 */
function readDatabaseUrl() {
  const databaseUrl = process.env.DATABASE_URL
    ?.trim() || null;

  if (!databaseUrl) {
    return null;
  }

  let parsedUrl;

  try {
    parsedUrl = new URL(databaseUrl);
  } catch {
    throw new Error(
      'DATABASE_URL bukan connection string yang valid.',
    );
  }

  if (
    !['postgres:', 'postgresql:'].includes(
      parsedUrl.protocol,
    )
  ) {
    throw new Error(
      'DATABASE_URL harus menggunakan skema postgres:// atau postgresql://.',
    );
  }

  const forbiddenSslParameters = [
    'ssl',
    'sslmode',
    'sslcert',
    'sslkey',
    'sslrootcert',
  ];

  for (const parameter of parsedUrl.searchParams.keys()) {
    if (
      forbiddenSslParameters.includes(
        parameter.toLowerCase(),
      )
    ) {
      throw new Error(
        `Parameter "${parameter}" tidak boleh dicantumkan di DATABASE_URL. Gunakan konfigurasi DATABASE_SSL dan DATABASE_SSL_CA_PATH.`,
      );
    }
  }

  return databaseUrl;
}

/**
 * Membaca konfigurasi dasar aplikasi.
 */
const nodeEnv = (
  process.env.NODE_ENV ?? 'development'
).trim();

const port = readPort();

const databaseUrl = readDatabaseUrl();

/**
 * SSL dinonaktifkan secara default.
 * Untuk PostgreSQL lokal, gunakan DATABASE_SSL=false.
 */
const databaseSsl = readBooleanEnv(
  'DATABASE_SSL',
  false,
);

/**
 * Lokasi CA certificate bersifat opsional.
 *
 * Jika berupa path relatif, lokasinya dihitung
 * dari direktori Backend.
 */
const rawCaPath = process.env.DATABASE_SSL_CA_PATH
  ?.trim() || null;

if (rawCaPath && !databaseSsl) {
  throw new Error(
    'DATABASE_SSL_CA_PATH hanya boleh digunakan ketika DATABASE_SSL=true.',
  );
}

const databaseSslCaPath = rawCaPath
  ? path.resolve(backendRoot, rawCaPath)
  : null;

/**
 * Daftar origin Front-End yang diizinkan.
 */
const corsOrigins = (
  process.env.CORS_ORIGINS ??
  'http://localhost:5173'
)
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

/**
 * Jumlah proxy tepercaya di depan backend (Nginx, load balancer, atau
 * platform hosting).
 *
 * 0 = tanpa proxy (alamat IP diambil langsung dari koneksi).
 * Isi sesuai jumlah proxy di depan server agar alamat IP pengunjung
 * terbaca benar. Alamat IP dipakai oleh pembatas login dan pembatas
 * permintaan; nilai yang salah membuat semua pengunjung terbaca sebagai
 * satu IP, atau membuat IP bisa dipalsukan.
 */
const trustProxyHops = readIntegerEnv('TRUST_PROXY_HOPS', 0, 0);

/**
 * Konfigurasi Gemini API untuk fitur penyusun pesanan dari chat.
 *
 * GEMINI_API_KEY bersifat opsional saat startup agar aplikasi tetap
 * berjalan tanpa fitur AI. Endpoint parse akan menolak request
 * dengan HTTP 503 jika kunci belum diisi.
 */
const gemini = Object.freeze({
  apiKey: process.env.GEMINI_API_KEY?.trim() || null,
  model: process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash',
  baseUrl: (
    process.env.GEMINI_BASE_URL?.trim() ||
    'https://generativelanguage.googleapis.com/v1beta'
  ).replace(/\/+$/, ''),
  timeoutMs: readIntegerEnv('GEMINI_TIMEOUT_MS', 30000, 1),
});

/**
 * Pilihan penyedia AI untuk fitur penyusun pesanan dari chat.
 *
 * gemini = backend memanggil Gemini langsung (butuh GEMINI_API_KEY).
 * team   = backend memanggil layanan AI tim (butuh AI_SERVICE_URL).
 */
const AI_PROVIDERS = Object.freeze({ GEMINI: 'gemini', TEAM: 'team' });

function readAiProvider() {
  const provider = process.env.AI_PROVIDER?.trim().toLowerCase() || AI_PROVIDERS.GEMINI;

  if (!Object.values(AI_PROVIDERS).includes(provider)) {
    throw new Error(
      `AI_PROVIDER harus salah satu dari: ${Object.values(AI_PROVIDERS).join(', ')}.`,
    );
  }

  return provider;
}

const ai = Object.freeze({
  provider: readAiProvider(),
  teamServiceUrl: process.env.AI_SERVICE_URL?.trim() || null,
  complexityServiceUrl: process.env.AI_COMPLEXITY_URL?.trim() || null,
  teamServiceTimeoutMs: readIntegerEnv('AI_SERVICE_TIMEOUT_MS', 30000, 1),
});

/**
 * Konfigurasi aplikasi yang siap digunakan.
 *
 * Object.freeze mencegah properti konfigurasi
 * diubah secara tidak sengaja selama aplikasi berjalan.
 */
export const env = Object.freeze({
  nodeEnv,
  port,
  databaseUrl,
  databaseSsl,
  databaseSslCaPath,
  corsOrigins,
  trustProxyHops,
  ai,
  gemini,
});
