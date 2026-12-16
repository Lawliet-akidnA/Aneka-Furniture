const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILED_ATTEMPTS = 5;

const loginAttempts = new Map();

/**
 * Membersihkan data percobaan login yang kedaluwarsa.
 */
function cleanupExpiredAttempts(currentTime) {
  for (const [key, value] of loginAttempts.entries()) {
    if (currentTime >= value.resetAt) {
      loginAttempts.delete(key);
    }
  }
}

/**
 * Membatasi maksimal lima kegagalan login
 * dari satu alamat IP dalam jendela 15 menit.
 */
export function loginRateLimit(req, res, next) {
  const currentTime = Date.now();

  cleanupExpiredAttempts(currentTime);

  const clientKey =
    req.ip ||
    req.socket?.remoteAddress ||
    'unknown';

  let attempt = loginAttempts.get(clientKey);

  if (!attempt || currentTime >= attempt.resetAt) {
    attempt = {
      failedAttempts: 0,
      resetAt: currentTime + WINDOW_MS,
    };

    loginAttempts.set(clientKey, attempt);
  }

  if (attempt.failedAttempts >= MAX_FAILED_ATTEMPTS) {
    const retryAfter = Math.max(
      1,
      Math.ceil(
        (attempt.resetAt - currentTime) / 1000,
      ),
    );

    return res
      .set('Retry-After', String(retryAfter))
      .status(429)
      .json({
        success: false,
        message:
          'Terlalu banyak percobaan login gagal. Silakan coba kembali setelah beberapa waktu.',
        data: null,
      });
  }

  /**
   * Memperbarui penghitung setelah respons login selesai.
   * Status 401 berarti kredensial tidak sesuai.
   * Status 200 berarti login berhasil.
   */
  res.once('finish', () => {
    if (res.statusCode === 401) {
      const latestAttempt = loginAttempts.get(clientKey);

      if (latestAttempt) {
        latestAttempt.failedAttempts += 1;

        loginAttempts.set(clientKey, latestAttempt);
      }

      return;
    }

    if (res.statusCode === 200) {
      loginAttempts.delete(clientKey);
    }
  });

  return next();
}