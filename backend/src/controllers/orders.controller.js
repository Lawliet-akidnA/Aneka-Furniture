
import {
  getAllOrders,
  getOrderById,
  createNewOrder,
  updateExistingOrder,
} from '../services/orders.service.js';

/**
 * GET /api/v1/orders
 * Mengambil seluruh daftar pesanan.
 */
export async function getAllOrdersController(req, res, next) {
  try {
    const orders = await getAllOrders();

    return res.status(200).json({
      success: true,
      message: 'Data pesanan berhasil diambil.',
      data: orders,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/v1/orders/:id
 * Mengambil detail pesanan beserta seluruh produknya.
 */
export async function getOrderByIdController(req, res, next) {
  try {
    const order = await getOrderById(req.params.id);

    return res.status(200).json({
      success: true,
      message: 'Detail pesanan berhasil diambil.',
      data: order,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/v1/orders
 * Membuat pesanan baru beserta detail produknya.
 */
export async function createOrderController(req, res, next) {
  try {
    const order = await createNewOrder(req.body);

    return res.status(201).json({
      success: true,
      message: 'Pesanan berhasil dibuat.',
      data: order,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * PUT /api/v1/orders/:id
 * Memperbarui informasi utama pesanan.
 *
 * Detail produk diperbarui melalui modul Order Items.
 */
export async function updateOrderController(req, res, next) {
  try {
    const order = await updateExistingOrder(
      req.params.id,
      req.body,
    );

    return res.status(200).json({
      success: true,
      message: 'Data pesanan berhasil diperbarui.',
      data: order,
    });
  } catch (error) {
    return next(error);
  }
}
