
import { Router } from 'express';

import {
  getAllCustomersController,
  getCustomerByIdController,
  createCustomerController,
  updateCustomerController,
} from '../controllers/customers.controller.js';

const router = Router();

/**
 * GET /
 * Mengambil seluruh data pelanggan.
 */
router.get('/', getAllCustomersController);

/**
 * POST /
 * Menambahkan pelanggan baru.
 */
router.post('/', createCustomerController);

/**
 * GET /:id
 * Mengambil detail pelanggan.
 */
router.get('/:id', getCustomerByIdController);

/**
 * PUT /:id
 * Memperbarui data pelanggan.
 */
router.put('/:id', updateCustomerController);

/**
 * DELETE /:id
 *
 * Sementara dinonaktifkan karena kebijakan
 * penghapusan data pelanggan belum ditetapkan.
 *
 * Mengembalikan HTTP 405 Method Not Allowed.
 * Tidak menjalankan proses penghapusan database.
 */
router.delete('/:id', (req, res) => {
  return res
    .set('Allow', 'GET, PUT')
    .status(405)
    .json({
      success: false,
      message:
        'Penghapusan data pelanggan belum diaktifkan karena kebijakan penghapusan belum ditetapkan.',
      data: null,
    });
});

export default router;
