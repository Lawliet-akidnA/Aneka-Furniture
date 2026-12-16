import { Router } from 'express';
import { checkDatabaseConnection } from '../config/database.js';

const router = Router();

router.get('/', (req, res) => {
  return res.status(200).json({
    success: true,
    message: 'Aneka Furniture API berjalan.',
    data: {
      service: 'aneka-furniture-backend',
      status: 'ok',
      timestamp: new Date().toISOString(),
    },
  });
});

router.get('/database', async (req, res) => {
  try {
    const database = await checkDatabaseConnection();

    return res.status(200).json({
      success: true,
      message: 'Koneksi PostgreSQL berhasil.',
      data: {
        status: 'connected',
        databaseTime: database.database_time,
      },
    });
  } catch (error) {
    console.error('[health] Database check failed:', error.message);

    return res.status(503).json({
      success: false,
      message: 'Database belum dapat diakses. Periksa DATABASE_URL dan layanan PostgreSQL.',
      data: {
        status: 'unavailable',
      },
    });
  }
});

export default router;
