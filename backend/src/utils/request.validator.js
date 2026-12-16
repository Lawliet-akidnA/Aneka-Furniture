
/**
 * Memastikan payload hanya memiliki properti
 * yang diizinkan oleh kontrak endpoint.
 *
 * @param {object} payload Data request.
 * @param {string[]} allowedFields Daftar properti yang diizinkan.
 * @param {string} fieldName Nama data untuk pesan error.
 *
 * @throws {Error} HTTP 400 jika payload bukan objek
 * atau mengandung properti yang tidak diizinkan.
 */
export function assertAllowedFields(
  payload,
  allowedFields,
  fieldName = 'Data',
) {
  if (
    !payload ||
    typeof payload !== 'object' ||
    Array.isArray(payload)
  ) {
    const error = new Error(
      `${fieldName} harus berupa objek.`,
    );

    error.statusCode = 400;
    throw error;
  }

  const allowedFieldSet = new Set(allowedFields);

  const unknownFields = Object.keys(payload).filter(
    (field) => !allowedFieldSet.has(field),
  );

  if (unknownFields.length > 0) {
    const error = new Error(
      `${fieldName} mengandung properti yang tidak diizinkan: ${unknownFields.join(', ')}.`,
    );

    error.statusCode = 400;
    error.code = 'UNKNOWN_PAYLOAD_FIELDS';

    throw error;
  }
}
