
import { Router } from 'express';

import {
  getAllDeliveriesController,
  getDeliveryByIdController,
  createDeliveryController,
  updateDeliveryController,
} from '../controllers/deliveries.controller.js';

const router = Router();

/**
 * GET /
 * Mengambil seluruh jadwal pengiriman.
 */
router.get('/', getAllDeliveriesController);

/**
 * POST /
 * Membuat jadwal pengiriman.
 */
router.post('/', createDeliveryController);

/**
 * GET /:id
 * Mengambil detail pengiriman.
 */
router.get('/:id', getDeliveryByIdController);

/**
 * PUT /:id
 * Memperbarui informasi dan status pengiriman.
 */
router.put('/:id', updateDeliveryController);

export default router;
