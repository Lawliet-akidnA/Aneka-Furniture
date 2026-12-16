
import {
  getDashboardSummary,
} from '../services/dashboard.service.js';

/**
 * GET /api/v1/dashboard/summary
 *
 * Mengambil ringkasan statistik Dashboard Admin.
 */
export async function getDashboardSummaryController(
  req,
  res,
  next,
) {
  try {
    const summary = await getDashboardSummary();

    res.set('Cache-Control', 'no-store');

    return res.status(200).json({
      success: true,
      message: 'Data Dashboard berhasil diambil.',
      data: summary,
    });
  } catch (error) {
    return next(error);
  }
}
