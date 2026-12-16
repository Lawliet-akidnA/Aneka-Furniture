/**
 * Status HTTP sementara yang layak dicoba ulang (layanan sibuk atau gangguan singkat).
 */
const DEFAULT_RETRYABLE_STATUSES = Object.freeze([429, 502, 503, 504]);

const DEFAULT_MAX_ATTEMPTS = 3;
const DEFAULT_BASE_DELAY_MS = 1500;

/**
 * Menunda eksekusi selama sejumlah milidetik.
 */
function sleep(durationMs) {
  return new Promise((resolve) => {
    setTimeout(resolve, durationMs);
  });
}

/**
 * Melepas isi respons yang tidak dipakai agar koneksi dapat dibebaskan.
 */
async function discardResponseBody(response) {
  try {
    await response.body?.cancel();
  } catch {
    // Tidak masalah jika isi respons sudah tertutup.
  }
}

/**
 * fetch dengan batas waktu per percobaan dan percobaan ulang bila layanan
 * membalas status sementara (misalnya 503 "high demand").
 *
 * Kesalahan jaringan dan timeout tidak diulang agar admin tidak menunggu
 * terlalu lama; keduanya langsung dilempar ke pemanggil.
 *
 * @param {string} url
 * @param {RequestInit} init Opsi fetch tanpa signal.
 * @param {object} options
 * @param {number} options.timeoutMs Batas waktu tiap percobaan.
 * @param {number} [options.maxAttempts] Jumlah maksimum percobaan.
 * @param {number} [options.baseDelayMs] Jeda awal; berlipat tiap percobaan.
 * @param {readonly number[]} [options.retryableStatuses]
 * @returns {Promise<Response>} Respons terakhir (bisa berstatus gagal).
 */
export async function fetchWithRetry(url, init, options) {
  const {
    timeoutMs,
    maxAttempts = DEFAULT_MAX_ATTEMPTS,
    baseDelayMs = DEFAULT_BASE_DELAY_MS,
    retryableStatuses = DEFAULT_RETRYABLE_STATUSES,
  } = options;

  let response;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    response = await fetch(url, {
      ...init,
      signal: AbortSignal.timeout(timeoutMs),
    });

    const shouldRetry =
      retryableStatuses.includes(response.status) && attempt < maxAttempts;

    if (!shouldRetry) {
      return response;
    }

    await discardResponseBody(response);
    await sleep(baseDelayMs * 2 ** (attempt - 1));
  }

  return response;
}
