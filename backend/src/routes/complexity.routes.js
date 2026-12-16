import { Router } from 'express';

import {
  estimateItemComplexityController,
  getComplexityOptionsController,
} from '../controllers/complexity.controller.js';

import {
  complexityRateLimit,
} from '../middlewares/rate-limit.middleware.js';

const router = Router();

router.get('/complexity/options', getComplexityOptionsController);

router.post(
  '/order-items/:id/complexity',
  complexityRateLimit,
  estimateItemComplexityController,
);

export default router;
