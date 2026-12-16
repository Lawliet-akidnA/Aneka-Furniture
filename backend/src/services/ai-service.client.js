import { fetchWithRetry } from '../utils/http-retry.js';

/**
 * Membuat HTTP error untuk middleware Error Handler.
 */
export function createAiHttpError(message, statusCode, code) {
  const error = new Error(message);

  error.statusCode = statusCode;
  error.code = code;

  return error;
}

/**
 * Mengubah status HTTP gagal dari layanan AI tim menjadi pesan untuk admin.
 */
function createStatusError(status) {
  if (status === 429 || status === 503) {
    return createAiHttpError(
      'Layanan AI sedang sibuk. Tunggu beberapa saat lalu coba lagi.',
      503,
      'AI_BUSY',
    );
  }

  if (status === 422) {
    return createAiHttpError(
      'Layanan AI menolak format permintaan. Hubungi pengembang aplikasi.',
      502,
      'AI_REQUEST_REJECTED',
    );
  }

  return createAiHttpError(
    'Layanan AI gagal memproses permintaan. Coba lagi.',
    502,
    'AI_REQUEST_FAILED',
  );
}

/**
 * Mengirim JSON ke layanan AI tim lalu mengembalikan objek JSON jawabannya.
 *
 * Isi permintaan tidak dicatat di log karena dapat memuat data pelanggan.
 *
 * @param {object} options
 * @param {string} options.url Alamat endpoint layanan AI.
 * @param {object} options.body Isi permintaan (akan dikirim sebagai JSON).
 * @param {string} options.logLabel Label singkat untuk log (tanpa data pribadi).
 * @param {number} options.timeoutMs Batas waktu tiap percobaan.
 * @returns {Promise<object>}
 */
export async function postJsonToAiService({
  url,
  body,
  logLabel,
  timeoutMs,
}) {
  let response;

  try {
    response = await fetchWithRetry(
      url,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      },
      { timeoutMs },
    );
  } catch (cause) {
    const isTimeout = cause?.name === 'TimeoutError';

    console.error(`[${logLabel}] Request failed:`, cause?.name, cause?.message);

    throw createAiHttpError(
      isTimeout
        ? 'Layanan AI terlalu lama merespons. Coba lagi.'
        : 'Layanan AI tidak dapat dihubungi. Coba lagi.',
      502,
      'AI_UNREACHABLE',
    );
  }

  if (!response.ok) {
    console.error(`[${logLabel}] HTTP`, response.status);

    throw createStatusError(response.status);
  }

  let payload;

  try {
    payload = await response.json();
  } catch {
    throw createAiHttpError(
      'Hasil layanan AI tidak berformat JSON yang valid. Coba lagi.',
      502,
      'AI_INVALID_JSON',
    );
  }

  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw createAiHttpError(
      'Hasil layanan AI tidak sesuai format yang diharapkan.',
      502,
      'AI_INVALID_JSON',
    );
  }

  return payload;
}
