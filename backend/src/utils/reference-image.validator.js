
/**
 * Memvalidasi URL foto referensi produk.
 *
 * Aturan:
 * - null, undefined, dan string kosong diperbolehkan.
 * - Nilai harus berupa string.
 * - Spasi di awal dan akhir dihapus.
 * - URL eksternal harus menggunakan HTTP atau HTTPS.
 * - URL internal hanya menerima pola endpoint foto produk.
 *
 * Catatan:
 * Fungsi ini memvalidasi format URL, bukan memastikan
 * file benar-benar tersedia pada layanan penyimpanan.
 */
export function validateReferenceImageUrl(
  value,
  fieldName = 'URL foto referensi',
) {
  // Foto referensi bersifat opsional.
  if (value === undefined || value === null) {
    return null;
  }

  if (typeof value !== 'string') {
    const error = new Error(
      `${fieldName} harus berupa teks.`,
    );

    error.statusCode = 400;
    throw error;
  }

  const normalizedUrl = value.trim();

  // String kosong dianggap tidak menyertakan foto.
  if (!normalizedUrl) {
    return null;
  }

  // Foto yang diunggah melalui API disimpan sebagai rute relatif privat.
  // Hanya pola rute produk yang dikenal yang diperbolehkan sebagai URL relatif.
  if (/^\/api\/v1\/order-items\/[1-9]\d*\/reference-image$/.test(normalizedUrl)) {
    return normalizedUrl;
  }

  let parsedUrl;

  try {
    parsedUrl = new URL(normalizedUrl);
  } catch {
    const error = new Error(
      `${fieldName} harus berupa URL HTTP/HTTPS yang valid atau rute foto referensi internal.`,
    );

    error.statusCode = 400;
    throw error;
  }

  if (
    !['http:', 'https:'].includes(parsedUrl.protocol) ||
    !parsedUrl.hostname
  ) {
    const error = new Error(
      `${fieldName} harus menggunakan protokol HTTP atau HTTPS.`,
    );

    error.statusCode = 400;
    throw error;
  }

  return normalizedUrl;
}
