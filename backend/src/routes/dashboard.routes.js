
import { Router } from 'express';

import {
  getDashboardSummaryController,
} from '../controllers/dashboard.controller.js';

const router = Router();

/**
 * GET /summary
 *
 * Mengambil statistik dan ringkasan Dashboard Admin.
 *
 * Endpoint lengkap:
 * GET /api/v1/dashboard/summary
 *
 * Autentikasi ditangani oleh middleware global
 * di app.js.
 */
router.get(
  '/summary',
  getDashboardSummaryController,
);

export default router;
