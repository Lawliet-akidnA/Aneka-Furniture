import {
  authenticateAdminToken,
} from '../services/admin-auth.service.js';

const AUTH_COOKIE_NAME = 'admin_session';

/**
 * Mengambil cookie berdasarkan nama.
 */
function getCookieValue(cookieHeader, cookieName) {
  if (typeof cookieHeader !== 'string') {
    return null;
  }

  const cookies = cookieHeader.split(';');

  for (const cookie of cookies) {
    const separatorIndex = cookie.indexOf('=');

    if (separatorIndex === -1) {
      continue;
    }

    const name = cookie
      .slice(0, separatorIndex)
      .trim();

    if (name !== cookieName) {
      continue;
    }

    return cookie
      .slice(separatorIndex + 1)
      .trim();
  }

  return null;
}

/**
 * Memastikan request memiliki sesi Admin yang valid.
 *
 * Token disimpan pada HttpOnly Cookie agar JavaScript
 * di browser tidak dapat membacanya.
 */
export async function authenticateAdminMiddleware(
  req,
  res,
  next,
) {
  try {
    const token = getCookieValue(
      req.headers.cookie,
      AUTH_COOKIE_NAME,
    );

    if (!token) {
      const error = new Error(
        'Autentikasi diperlukan. Silakan login sebagai Admin.',
      );

      error.statusCode = 401;

      return next(error);
    }

    const session = await authenticateAdminToken(token);

    if (!session) {
      const error = new Error(
        'Sesi login tidak valid atau sudah berakhir. Silakan login kembali.',
      );

      error.statusCode = 401;

      return next(error);
    }

    req.admin = session.admin;
    req.adminSessionTokenHash = session.tokenHash;

    return next();
  } catch (error) {
    return next(error);
  }
}