import {
  estimateItemComplexity,
  getComplexityOptions,
} from '../services/complexity.service.js';

/**
 * GET /api/v1/complexity/options
 *
 * Daftar pilihan yang dikenali model estimasi kompleksitas.
 */
export function getComplexityOptionsController(req, res, next) {
  try {
    return res.status(200).json({
      success: true,
      message: 'Pilihan estimasi kompleksitas berhasil diambil.',
      data: getComplexityOptions(),
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/v1/order-items/:id/complexity
 *
 * Menghitung dan menyimpan estimasi kompleksitas satu barang.
 */
export async function estimateItemComplexityController(req, res, next) {
  try {
    const result = await estimateItemComplexity(req.params.id, req.body);

    res.set('Cache-Control', 'no-store');

    return res.status(200).json({
      success: true,
      message: 'Estimasi kompleksitas berhasil dihitung.',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}
