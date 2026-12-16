
import {
  getAllDeliveries,
  getDeliveryById,
  createNewDelivery,
  updateExistingDelivery,
  completeOrder,
} from '../services/deliveries.service.js';

/**
 * GET /api/v1/deliveries
 * Mengambil seluruh daftar pengiriman.
 */
export async function getAllDeliveriesController(req, res, next) {
  try {
    const deliveries = await getAllDeliveries();

    return res.status(200).json({
      success: true,
      message: 'Data pengiriman berhasil diambil.',
      data: deliveries,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/v1/deliveries/:id
 * Mengambil detail pengiriman.
 */
export async function getDeliveryByIdController(req, res, next) {
  try {
    const delivery = await getDeliveryById(req.params.id);

    return res.status(200).json({
      success: true,
      message: 'Detail pengiriman berhasil diambil.',
      data: delivery,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/v1/deliveries
 * Membuat jadwal pengiriman baru.
 */
export async function createDeliveryController(req, res, next) {
  try {
    const delivery = await createNewDelivery(req.body);

    return res.status(201).json({
      success: true,
      message: 'Jadwal pengiriman berhasil dibuat.',
      data: delivery,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * PUT /api/v1/deliveries/:id
 * Memperbarui informasi dan status pengiriman.
 */
export async function updateDeliveryController(req, res, next) {
  try {
    const delivery = await updateExistingDelivery(
      req.params.id,
      req.body,
    );

    return res.status(200).json({
      success: true,
      message: 'Data pengiriman berhasil diperbarui.',
      data: delivery,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * PUT /api/v1/orders/:orderId/completion
 * Mengonfirmasi penyelesaian pesanan.
 */
export async function confirmOrderCompletionController(req, res, next) {
  try {
    const order = await completeOrder(req.params.orderId);

    return res.status(200).json({
      success: true,
      message: 'Penyelesaian pesanan berhasil dikonfirmasi.',
      data: order,
    });
  } catch (error) {
    return next(error);
  }
}
