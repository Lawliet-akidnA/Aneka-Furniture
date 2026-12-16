/**
 * Pembatas jumlah permintaan per alamat IP (disimpan di memori proses).
 *
 * Catatan: penghitung hilang saat server restart dan tidak dibagi
 * antar-instance. Cukup untuk satu proses; gunakan penyimpanan bersama
 * (misalnya Redis) jika aplikasi dijalankan lebih dari satu instance.
 */

/**
 * Batas permintaan halaman publik (progres pesanan).
 * Halaman memuat ulang data tiap 60 detik, jadi batas ini longgar
 * untuk pengunjung biasa.
 */
const PUBLIC_WINDOW_MS = 60 * 1000;
const PUBLIC_MAX_REQUESTS = 60;

/**
 * Batas pemanggilan AI (melindungi kuota Gemini).
 */
const PARSE_ORDER_WINDOW_MS = 60 * 1000;
const PARSE_ORDER_MAX_REQUESTS = 10;

/**
 * Batas permintaan estimasi kompleksitas (memanggil layanan tim AI).
 */
const COMPLEXITY_WINDOW_MS = 60 * 1000;
const COMPLEXITY_MAX_REQUESTS = 20;

/**
 * Membuat middleware pembatas permintaan.
 *
 * @param {object} options
 * @param {number} options.windowMs Lama jendela penghitungan (ms).
 * @param {number} options.maxRequests Jumlah maksimum permintaan per jendela.
 * @param {string} options.message Pesan saat batas terlampaui.
 */
export function createRateLimiter({ windowMs, maxRequests, message }) {
  const hits = new Map();
  let nextCleanupAt = Date.now() + windowMs;

  function cleanupExpiredHits(currentTime) {
    if (currentTime < nextCleanupAt) {
      return;
    }

    for (const [clientKey, record] of hits) {
      if (currentTime >= record.resetAt) {
        hits.delete(clientKey);
      }
    }

    nextCleanupAt = currentTime + windowMs;
  }

  return function rateLimit(req, res, next) {
    const currentTime = Date.now();

    cleanupExpiredHits(currentTime);

    const clientKey = req.ip || req.socket?.remoteAddress || 'unknown';
    let record = hits.get(clientKey);

    if (!record || currentTime >= record.resetAt) {
      record = { count: 0, resetAt: currentTime + windowMs };
      hits.set(clientKey, record);
    }

    record.count += 1;

    if (record.count > maxRequests) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((record.resetAt - currentTime) / 1000),
      );

      res.set('Retry-After', String(retryAfterSeconds));

      const error = new Error(message);

      error.statusCode = 429;
      error.code = 'TOO_MANY_REQUESTS';

      return next(error);
    }

    return next();
  };
}

export const publicRateLimit = createRateLimiter({
  windowMs: PUBLIC_WINDOW_MS,
  maxRequests: PUBLIC_MAX_REQUESTS,
  message: 'Terlalu banyak permintaan. Coba lagi sebentar lagi.',
});

export const parseOrderRateLimit = createRateLimiter({
  windowMs: PARSE_ORDER_WINDOW_MS,
  maxRequests: PARSE_ORDER_MAX_REQUESTS,
  message: 'Terlalu banyak permintaan ke fitur AI. Tunggu sebentar lalu coba lagi.',
});

export const complexityRateLimit = createRateLimiter({
  windowMs: COMPLEXITY_WINDOW_MS,
  maxRequests: COMPLEXITY_MAX_REQUESTS,
  message: 'Terlalu banyak permintaan estimasi. Tunggu sebentar lalu coba lagi.',
});
