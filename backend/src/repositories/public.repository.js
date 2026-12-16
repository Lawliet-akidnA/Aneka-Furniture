import { pool } from '../config/database.js';

/**
 * Jumlah hari pesanan yang sudah selesai tetap tampil di halaman publik.
 */
const COMPLETED_ORDER_VISIBLE_DAYS = 14;

/**
 * Jumlah maksimum pesanan yang dikirim ke halaman publik.
 */
const PUBLIC_ORDER_LIMIT = 50;

/**
 * Memastikan koneksi PostgreSQL tersedia.
 */
function getDatabasePool() {
  if (!pool) {
    const error = new Error('Koneksi database belum dikonfigurasi.');

    error.statusCode = 503;

    throw error;
  }

  return pool;
}

/**
 * Mengambil pesanan aktif beserta produk dan status pengirimannya.
 *
 * Hanya kolom yang aman untuk publik yang dipilih. Nomor telepon,
 * alamat, nominal DP, catatan, dan foto referensi sengaja tidak diambil.
 */
export async function findPublicOrders() {
  const db = getDatabasePool();

  const query = `
    SELECT
      o.order_code,
      c.customer_name,
      o.order_date,
      o.target_delivery_date,
      o.completed_at,
      d.delivery_status,
      d.scheduled_date,
      COALESCE(
        JSON_AGG(
          JSON_BUILD_OBJECT(
            'product_name', oi.product_name,
            'quantity', oi.quantity,
            'production_status', oi.production_status
          )
          ORDER BY oi.id
        ) FILTER (WHERE oi.id IS NOT NULL),
        '[]'::JSON
      ) AS items
    FROM orders o
    INNER JOIN customers c ON c.id = o.customer_id
    LEFT JOIN deliveries d ON d.order_id = o.id
    LEFT JOIN order_items oi ON oi.order_id = o.id
    WHERE
      o.completed_at IS NULL
      OR o.completed_at > NOW() - MAKE_INTERVAL(days => $1)
    GROUP BY
      o.id,
      c.customer_name,
      d.delivery_status,
      d.scheduled_date
    ORDER BY
      (o.completed_at IS NOT NULL) ASC,
      o.target_delivery_date ASC,
      o.id DESC
    LIMIT $2;
  `;

  const result = await db.query(query, [
    COMPLETED_ORDER_VISIBLE_DAYS,
    PUBLIC_ORDER_LIMIT,
  ]);

  return result.rows;
}
