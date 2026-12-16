
import { Router } from 'express';

import {
  loginAdminController,
  getCurrentAdminController,
  logoutAdminController,
} from '../controllers/admin-auth.controller.js';

import {
  authenticateAdminMiddleware,
} from '../middlewares/authenticate-admin.middleware.js';

import {
  loginRateLimit,
} from '../middlewares/login-rate-limit.middleware.js';

const router = Router();

/**
 * Semua respons autentikasi tidak boleh disimpan
 * dalam cache browser atau perantara.
 */
router.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  res.set('Pragma', 'no-cache');

  return next();
});

/**
 * POST /api/v1/auth/login
 *
 * Endpoint publik untuk login Admin.
 */
router.post(
  '/login',
  loginRateLimit,
  loginAdminController,
);

/**
 * GET /api/v1/auth/me
 *
 * Mengambil identitas Admin yang sedang login.
 */
router.get(
  '/me',
  authenticateAdminMiddleware,
  getCurrentAdminController,
);

/**
 * POST /api/v1/auth/logout
 *
 * Logout dan mencabut sesi aktif.
 */
router.post(
  '/logout',
  authenticateAdminMiddleware,
  logoutAdminController,
);

export default router;
