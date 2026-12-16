import { Router } from 'express';

import {
  getPublicOverviewController,
} from '../controllers/public.controller.js';

const router = Router();

/**
 * Semua rute publik hanya boleh GET (read-only).
 */
router.get('/overview', getPublicOverviewController);

export default router;
