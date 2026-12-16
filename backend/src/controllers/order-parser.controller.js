import { parseOrderFromText } from '../services/order-parser.service.js';

/**
 * POST /api/v1/orders/parse
 *
 * Mengubah chat mentah customer menjadi draf pesanan untuk dicek admin.
 * Endpoint ini tidak menyimpan data apa pun.
 */
export async function parseOrderTextController(req, res, next) {
  try {
    const result = await parseOrderFromText(req.body?.raw_text);

    res.set('Cache-Control', 'no-store');

    return res.status(200).json({
      success: true,
      message: 'Chat berhasil disusun menjadi draf pesanan. Mohon periksa sebelum disimpan.',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}
