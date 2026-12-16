
import { Router } from 'express';

import {
  getAllOrdersController,
  getOrderByIdController,
  createOrderController,
  updateOrderController,
} from '../controllers/orders.controller.js';

import {
  parseOrderTextController,
} from '../controllers/order-parser.controller.js';

import {
  parseOrderRateLimit,
} from '../middlewares/rate-limit.middleware.js';

import {
  confirmOrderCompletionController,
} from '../controllers/deliveries.controller.js';

const router = Router();

/**
 * GET /
 * Mengambil seluruh daftar pesanan.
 */
router.get('/', getAllOrdersController);

/**
 * POST /parse
 * Menyusun draf pesanan dari chat mentah customer (tidak menyimpan data).
 */
router.post('/parse', parseOrderRateLimit, parseOrderTextController);

/**
 * POST /
 * Membuat pesanan baru.
 */
router.post('/', createOrderController);

/**
 * GET /:id
 * Mengambil detail pesanan berdasarkan ID.
 */
router.get('/:id', getOrderByIdController);

/**
 * PUT /:id
 * Memperbarui informasi pesanan.
 */
router.put('/:id', updateOrderController);

/**
 * PUT /:orderId/completion
 * Mengonfirmasi penyelesaian pesanan.
 */
router.put(
  '/:orderId/completion',
  confirmOrderCompletionController,
);

export default router;
