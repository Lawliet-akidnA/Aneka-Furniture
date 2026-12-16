import { env } from '../config/env.js';

function getErrorStatusCode(error) {
  if (Number.isInteger(error.statusCode)) {
    return error.statusCode;
  }

  if (error.name === 'MulterError') {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return 413;
    }

    return 400;
  }

  if (Number.isInteger(error.status)) {
    return error.status;
  }

  return 500;
}

function getClientMessage(error, statusCode) {
  if (error.name === 'MulterError') {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return 'Ukuran foto referensi maksimal 5 MB.';
    }

    if (error.code === 'LIMIT_UNEXPECTED_FILE') {
      return 'Gunakan satu file dengan nama field image.';
    }

    return 'Berkas foto referensi tidak dapat diproses.';
  }

  return statusCode >= 500
    ? 'Terjadi kesalahan internal pada server.'
    : error.message || 'Permintaan tidak dapat diproses.';
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  const statusCode = getErrorStatusCode(error);

  if (statusCode >= 500) {
    console.error('[api] Internal error:', error.message);
  }

  return res.status(statusCode).json({
    success: false,
    message: getClientMessage(error, statusCode),
    data: null,
    ...(env.nodeEnv === 'development' && statusCode < 500
      ? { details: error.details ?? null }
      : {}),
  });
}
