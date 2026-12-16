import { Router } from 'express';

import {
  getOrderItemsController,
  createOrderItemController,
  getOrderItemController,
  updateOrderItemController,
  deleteOrderItemController,
  uploadOrderItemReferenceImageController,
  getOrderItemReferenceImageController,
  deleteOrderItemReferenceImageController,
} from '../controllers/order-items.controller.js';

import {
  uploadReferenceImage,
} from '../middlewares/upload-reference-image.middleware.js';

const router = Router();

router.get('/orders/:orderId/items', getOrderItemsController);
router.post('/orders/:orderId/items', createOrderItemController);

// Rute foto didefinisikan sebelum rute parameter umum produk.
router.post(
  '/order-items/:id/reference-image',
  uploadReferenceImage,
  uploadOrderItemReferenceImageController,
);
router.get(
  '/order-items/:id/reference-image',
  getOrderItemReferenceImageController,
);
router.delete(
  '/order-items/:id/reference-image',
  deleteOrderItemReferenceImageController,
);

router.get('/order-items/:id', getOrderItemController);
router.put('/order-items/:id', updateOrderItemController);
router.delete('/order-items/:id', deleteOrderItemController);

export default router;
