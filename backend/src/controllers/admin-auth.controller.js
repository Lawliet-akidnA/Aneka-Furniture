
import { env } from '../config/env.js';

import {
  loginAdmin,
  logoutAdmin,
} from '../services/admin-auth.service.js';

const AUTH_COOKIE_NAME = 'admin_session';

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: env.nodeEnv === 'production',
  sameSite: env.nodeEnv === 'production' ? 'none' : 'lax',
  path: '/api/v1',
};

/**
 * POST /api/v1/auth/login
 *
 * Login Admin dan membuat sesi.
 */
export async function loginAdminController(req, res, next) {
  try {
    const result = await loginAdmin(req.body);

    const expiresAt = new Date(result.expires_at);

    const maxAge = Math.max(
      1,
      expiresAt.getTime() - Date.now(),
    );

    res.cookie(
      AUTH_COOKIE_NAME,
      result.token,
      {
        ...COOKIE_OPTIONS,
        maxAge,
        expires: expiresAt,
      },
    );

    return res.status(200).json({
      success: true,
      message: 'Login Admin berhasil.',
      data: {
        admin: result.admin,
        expires_at: result.expires_at,
      },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/v1/auth/me
 *
 * Mengambil identitas Admin yang sedang login.
 */
export function getCurrentAdminController(req, res) {
  return res.status(200).json({
    success: true,
    message: 'Identitas Admin berhasil diambil.',
    data: {
      admin: req.admin,
    },
  });
}

/**
 * POST /api/v1/auth/logout
 *
 * Mencabut sesi dan menghapus cookie.
 */
export async function logoutAdminController(req, res, next) {
  try {
    await logoutAdmin(req.adminSessionTokenHash);

    res.clearCookie(
      AUTH_COOKIE_NAME,
      COOKIE_OPTIONS,
    );

    return res.status(200).json({
      success: true,
      message: 'Logout Admin berhasil.',
      data: null,
    });
  } catch (error) {
    return next(error);
  }
}
