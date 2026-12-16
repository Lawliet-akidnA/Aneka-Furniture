import {
  getOrderItems,
  getOrderItem,
  addOrderItem,
  updateExistingOrderItem,
  removeOrderItem,
  uploadOrderItemReferenceImage,
  getOrderItemReferenceImage,
  deleteOrderItemReferenceImage,
} from '../services/order-items.service.js';

export async function getOrderItemsController(req, res, next) {
  try {
    const items = await getOrderItems(req.params.orderId);
    return res.status(200).json({
      success: true,
      message: 'Data produk dalam pesanan berhasil diambil.',
      data: items,
    });
  } catch (error) {
    return next(error);
  }
}

export async function createOrderItemController(req, res, next) {
  try {
    const item = await addOrderItem(req.params.orderId, req.body);
    return res.status(201).json({
      success: true,
      message: 'Produk berhasil ditambahkan ke pesanan.',
      data: item,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getOrderItemController(req, res, next) {
  try {
    const item = await getOrderItem(req.params.id);
    return res.status(200).json({
      success: true,
      message: 'Detail produk berhasil diambil.',
      data: item,
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateOrderItemController(req, res, next) {
  try {
    const item = await updateExistingOrderItem(req.params.id, req.body);
    return res.status(200).json({
      success: true,
      message: 'Data produk berhasil diperbarui.',
      data: item,
    });
  } catch (error) {
    return next(error);
  }
}

export async function deleteOrderItemController(req, res, next) {
  try {
    const result = await removeOrderItem(req.params.id);
    return res.status(200).json({
      success: true,
      message: 'Produk berhasil dihapus dari pesanan.',
      data: {
        id: result.id,
        order_id: result.order_id,
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function uploadOrderItemReferenceImageController(req, res, next) {
  try {
    const item = await uploadOrderItemReferenceImage(
      req.params.id,
      req.file,
    );

    return res.status(200).json({
      success: true,
      message: 'Foto referensi produk berhasil diunggah.',
      data: item,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getOrderItemReferenceImageController(req, res, next) {
  try {
    const image = await getOrderItemReferenceImage(req.params.id);

    res.set({
      'Content-Type': image.contentType,
      'Content-Disposition': `inline; filename="${encodeURIComponent(image.fileName)}"`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      'Vary': 'Cookie',
    });

    return res.status(200).send(image.content);
  } catch (error) {
    return next(error);
  }
}

export async function deleteOrderItemReferenceImageController(req, res, next) {
  try {
    const result = await deleteOrderItemReferenceImage(req.params.id);
    return res.status(200).json({
      success: true,
      message: 'Foto referensi produk berhasil dihapus.',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}
