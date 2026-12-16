import { getPublicOverview } from '../services/public.service.js';

/**
 * GET /api/v1/public/overview
 *
 * Endpoint tanpa login untuk halaman pelanggan (hanya baca).
 */
export async function getPublicOverviewController(req, res, next) {
  try {
    const overview = await getPublicOverview();

    res.set('Cache-Control', 'public, max-age=30');

    return res.status(200).json({
      success: true,
      message: 'Data progres pesanan berhasil diambil.',
      data: overview,
    });
  } catch (error) {
    return next(error);
  }
}
