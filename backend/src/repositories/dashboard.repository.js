
import { pool } from '../config/database.js';

/**
 * Memastikan koneksi PostgreSQL tersedia.
 */
function getDatabasePool() {
  if (!pool) {
    const error = new Error(
      'Koneksi database belum dikonfigurasi.',
    );

    error.statusCode = 503;

    throw error;
  }

  return pool;
}

/**
 * Mengambil seluruh data monitoring Dashboard Admin.
 *
 * Kelompok data:
 * 1. Statistik keseluruhan pesanan.
 * 2. Statistik produksi berdasarkan produk dan unit.
 * 3. Lima pesanan terbaru.
 * 4. Ringkasan pesanan aktif berdasarkan produksi.
 * 5. Sepuluh produk terbaru dalam monitoring produksi.
 * 6. Lima jadwal pengiriman yang akan datang.
 * 7. Lima pengiriman yang terlambat.
 * 8. Pesanan yang menunggu konfirmasi selesai.
 *
 * Semua data diambil menggunakan satu SQL statement
 * agar menggunakan satu snapshot database.
 */
export async function findDashboardSummary() {
  const db = getDatabasePool();

  const query = `
    WITH item_summary AS (
      SELECT
        oi.order_id,

        COUNT(*)::INTEGER AS item_count,

        COALESCE(
          SUM(oi.quantity),
          0
        )::BIGINT AS total_quantity,

        COUNT(*) FILTER (
          WHERE oi.production_status = 'NEW'
        )::INTEGER AS new_item_count,

        COALESCE(
          SUM(oi.quantity) FILTER (
            WHERE oi.production_status = 'NEW'
          ),
          0
        )::BIGINT AS new_item_quantity,

        COUNT(*) FILTER (
          WHERE oi.production_status = 'IN_PRODUCTION'
        )::INTEGER AS in_production_item_count,

        COALESCE(
          SUM(oi.quantity) FILTER (
            WHERE oi.production_status = 'IN_PRODUCTION'
          ),
          0
        )::BIGINT AS in_production_item_quantity,

        COUNT(*) FILTER (
          WHERE oi.production_status = 'READY_TO_SHIP'
        )::INTEGER AS ready_to_ship_item_count,

        COALESCE(
          SUM(oi.quantity) FILTER (
            WHERE oi.production_status = 'READY_TO_SHIP'
          ),
          0
        )::BIGINT AS ready_to_ship_item_quantity,

        CASE
          WHEN BOOL_AND(
            oi.production_status = 'NEW'
          )
            THEN 'NEW'

          WHEN BOOL_AND(
            oi.production_status = 'READY_TO_SHIP'
          )
            THEN 'READY_TO_SHIP'

          ELSE 'IN_PROGRESS'
        END AS overall_production_status,

        MAX(oi.updated_at) AS last_production_update

      FROM order_items oi

      GROUP BY oi.order_id
    ),

    /**
     * Menggabungkan data pesanan, pelanggan,
     * ringkasan produk, dan pengiriman.
     */
    order_summary AS (
      SELECT
        o.id,
        o.order_code,
        o.customer_id,

        c.customer_name,

        o.order_date,
        o.target_delivery_date,
        o.completed_at,
        o.created_at,

        COALESCE(
          item_summary.item_count,
          0
        )::INTEGER AS item_count,

        COALESCE(
          item_summary.total_quantity,
          0
        )::BIGINT AS total_quantity,

        COALESCE(
          item_summary.new_item_count,
          0
        )::INTEGER AS new_item_count,

        COALESCE(
          item_summary.new_item_quantity,
          0
        )::BIGINT AS new_item_quantity,

        COALESCE(
          item_summary.in_production_item_count,
          0
        )::INTEGER AS in_production_item_count,

        COALESCE(
          item_summary.in_production_item_quantity,
          0
        )::BIGINT AS in_production_item_quantity,

        COALESCE(
          item_summary.ready_to_ship_item_count,
          0
        )::INTEGER AS ready_to_ship_item_count,

        COALESCE(
          item_summary.ready_to_ship_item_quantity,
          0
        )::BIGINT AS ready_to_ship_item_quantity,

        item_summary.overall_production_status,

        item_summary.last_production_update,

        d.id AS delivery_id,
        d.delivery_status,
        d.scheduled_date,
        d.delivered_at

      FROM orders o

      INNER JOIN customers c
        ON c.id = o.customer_id

      LEFT JOIN item_summary
        ON item_summary.order_id = o.id

      LEFT JOIN deliveries d
        ON d.order_id = o.id
    ),

    /**
     * Statistik keseluruhan pesanan.
     */
    order_statistics AS (
      SELECT
        COUNT(*)::INTEGER AS total_orders,

        COUNT(*) FILTER (
          WHERE
            completed_at IS NULL
            AND overall_production_status = 'NEW'
        )::INTEGER AS new_orders,

        COUNT(*) FILTER (
          WHERE
            completed_at IS NULL
            AND overall_production_status = 'IN_PROGRESS'
        )::INTEGER AS in_progress_orders,

        COUNT(*) FILTER (
          WHERE
            completed_at IS NULL
            AND overall_production_status = 'READY_TO_SHIP'
            AND (
              delivery_status IS NULL
              OR delivery_status = 'READY_TO_SHIP'
            )
        )::INTEGER AS ready_to_ship_orders,

        COUNT(*) FILTER (
          WHERE delivery_status = 'IN_TRANSIT'
        )::INTEGER AS in_transit_deliveries,

        COUNT(*) FILTER (
          WHERE completed_at IS NOT NULL
        )::INTEGER AS completed_orders,

        COUNT(*) FILTER (
          WHERE
            delivery_status = 'DELIVERED'
            AND completed_at IS NULL
        )::INTEGER AS delivered_pending_confirmation,

        COUNT(*) FILTER (
          WHERE
            item_count = 0
            AND completed_at IS NULL
        )::INTEGER AS orders_without_items,

        COUNT(*) FILTER (
          WHERE
            delivery_status IN (
              'READY_TO_SHIP',
              'IN_TRANSIT'
            )
            AND scheduled_date < CURRENT_DATE
        )::INTEGER AS overdue_deliveries

      FROM order_summary
    ),

    /**
     * Statistik produksi aktif.
     *
     * Produk dari pesanan yang sudah selesai atau
     * sudah berstatus DELIVERED tidak dihitung
     * sebagai pekerjaan produksi aktif.
     */
    production_statistics AS (
      SELECT
        COUNT(*)::INTEGER AS total_items,

        COALESCE(
          SUM(oi.quantity),
          0
        )::BIGINT AS total_units,

        COUNT(*) FILTER (
          WHERE oi.production_status = 'NEW'
        )::INTEGER AS new_items,

        COALESCE(
          SUM(oi.quantity) FILTER (
            WHERE oi.production_status = 'NEW'
          ),
          0
        )::BIGINT AS new_units,

        COUNT(*) FILTER (
          WHERE oi.production_status = 'IN_PRODUCTION'
        )::INTEGER AS in_production_items,

        COALESCE(
          SUM(oi.quantity) FILTER (
            WHERE oi.production_status = 'IN_PRODUCTION'
          ),
          0
        )::BIGINT AS in_production_units,

        COUNT(*) FILTER (
          WHERE oi.production_status = 'READY_TO_SHIP'
        )::INTEGER AS ready_to_ship_items,

        COALESCE(
          SUM(oi.quantity) FILTER (
            WHERE oi.production_status = 'READY_TO_SHIP'
          ),
          0
        )::BIGINT AS ready_to_ship_units

      FROM order_items oi

      INNER JOIN orders o
        ON o.id = oi.order_id

      LEFT JOIN deliveries d
        ON d.order_id = o.id

      WHERE
        o.completed_at IS NULL
        AND d.delivery_status IS DISTINCT FROM 'DELIVERED'
    )

    SELECT

      /**
       * 1. Statistik utama pesanan.
       */
      JSONB_BUILD_OBJECT(
        'total_orders',
        order_statistics.total_orders,

        'new_orders',
        order_statistics.new_orders,

        'in_progress_orders',
        order_statistics.in_progress_orders,

        'ready_to_ship_orders',
        order_statistics.ready_to_ship_orders,

        'in_transit_deliveries',
        order_statistics.in_transit_deliveries,

        'completed_orders',
        order_statistics.completed_orders,

        'delivered_pending_confirmation',
        order_statistics.delivered_pending_confirmation,

        'orders_without_items',
        order_statistics.orders_without_items,

        'overdue_deliveries',
        order_statistics.overdue_deliveries
      ) AS statistics,

      /**
       * 2. Ringkasan produksi.
       *
       * items = jumlah baris produk.
       * units = jumlah fisik berdasarkan quantity.
       */
      JSONB_BUILD_OBJECT(
        'total_items',
        production_statistics.total_items,

        'total_units',
        production_statistics.total_units,

        'new_items',
        production_statistics.new_items,

        'new_units',
        production_statistics.new_units,

        'in_production_items',
        production_statistics.in_production_items,

        'in_production_units',
        production_statistics.in_production_units,

        'ready_to_ship_items',
        production_statistics.ready_to_ship_items,

        'ready_to_ship_units',
        production_statistics.ready_to_ship_units
      ) AS production_summary,

      /**
       * 3. Lima pesanan terbaru.
       */
      (
        SELECT
          COALESCE(
            JSONB_AGG(
              JSONB_BUILD_OBJECT(
                'id',
                recent.id::TEXT,

                'order_code',
                recent.order_code,

                'customer_id',
                recent.customer_id::TEXT,

                'customer_name',
                recent.customer_name,

                'order_date',
                recent.order_date,

                'target_delivery_date',
                recent.target_delivery_date,

                'created_at',
                recent.created_at,

                'completed_at',
                recent.completed_at,

                'item_count',
                recent.item_count,

                'total_quantity',
                recent.total_quantity,

                'overall_production_status',
                recent.overall_production_status,

                'overall_production_status_label',
                CASE recent.overall_production_status
                  WHEN 'NEW'
                    THEN 'Pesanan Baru'

                  WHEN 'IN_PROGRESS'
                    THEN 'Dalam Proses Produksi'

                  WHEN 'READY_TO_SHIP'
                    THEN 'Siap Kirim'

                  ELSE 'Belum Ada Produk'
                END,

                'order_status',
                CASE
                  WHEN recent.completed_at IS NOT NULL
                    THEN 'COMPLETED'

                  WHEN recent.item_count = 0
                    THEN 'NO_ITEMS'

                  ELSE recent.overall_production_status
                END,

                'delivery_status',
                recent.delivery_status,

                'scheduled_date',
                recent.scheduled_date
              )
              ORDER BY
                recent.created_at DESC,
                recent.id DESC
            ),

            '[]'::JSONB
          )

        FROM (
          SELECT *
          FROM order_summary

          ORDER BY
            created_at DESC,
            id DESC

          LIMIT 5
        ) AS recent
      ) AS recent_orders,

      /**
       * 4. Monitoring pesanan aktif berdasarkan produksi.
       *
       * Menampilkan maksimal sepuluh pesanan aktif
       * dengan ringkasan status produk.
       */
      (
        SELECT
          COALESCE(
            JSONB_AGG(
              JSONB_BUILD_OBJECT(
                'order_id',
                active.id::TEXT,

                'order_code',
                active.order_code,

                'customer_name',
                active.customer_name,

                'order_date',
                active.order_date,

                'target_delivery_date',
                active.target_delivery_date,

                'item_count',
                active.item_count,

                'total_quantity',
                active.total_quantity,

                'new_item_count',
                active.new_item_count,

                'new_item_quantity',
                active.new_item_quantity,

                'in_production_item_count',
                active.in_production_item_count,

                'in_production_item_quantity',
                active.in_production_item_quantity,

                'ready_to_ship_item_count',
                active.ready_to_ship_item_count,

                'ready_to_ship_item_quantity',
                active.ready_to_ship_item_quantity,

                'overall_production_status',
                active.overall_production_status,

                'last_production_update',
                active.last_production_update
              )
              ORDER BY
                active.last_production_update DESC NULLS LAST,
                active.created_at DESC
            ),

            '[]'::JSONB
          )

        FROM (
          SELECT *
          FROM order_summary

          WHERE
            completed_at IS NULL
            AND item_count > 0
            AND delivery_status IS DISTINCT FROM 'DELIVERED'

          ORDER BY
            last_production_update DESC NULLS LAST,
            created_at DESC

          LIMIT 10
        ) AS active
      ) AS production_orders,

      /**
       * 5. Monitoring detail produk produksi.
       *
       * Mengambil sepuluh produk yang paling baru
       * mengalami perubahan data produksi.
       */
      (
        SELECT
          COALESCE(
            JSONB_AGG(
              JSONB_BUILD_OBJECT(
                'item_id',
                monitored.id::TEXT,

                'order_id',
                monitored.order_id::TEXT,

                'order_code',
                monitored.order_code,

                'customer_name',
                monitored.customer_name,

                'product_name',
                monitored.product_name,

                'quantity',
                monitored.quantity,

                'length_cm',
                monitored.length_cm::TEXT,

                'width_cm',
                monitored.width_cm::TEXT,

                'height_cm',
                monitored.height_cm::TEXT,

                'production_status',
                monitored.production_status,

                'production_status_label',
                CASE monitored.production_status
                  WHEN 'NEW'
                    THEN 'Belum Diproduksi'

                  WHEN 'IN_PRODUCTION'
                    THEN 'Sedang Diproduksi'

                  WHEN 'READY_TO_SHIP'
                    THEN 'Siap Kirim'

                  ELSE 'Tidak Diketahui'
                END,

                'production_notes',
                monitored.production_notes,

                'production_started_at',
                monitored.production_started_at,

                'production_completed_at',
                monitored.production_completed_at,

                'updated_at',
                monitored.updated_at
              )
              ORDER BY
                monitored.updated_at DESC,
                monitored.id DESC
            ),

            '[]'::JSONB
          )

        FROM (
          SELECT
            oi.id,
            oi.order_id,

            o.order_code,
            c.customer_name,

            oi.product_name,
            oi.quantity,

            oi.length_cm,
            oi.width_cm,
            oi.height_cm,

            oi.production_status,
            oi.production_notes,

            oi.production_started_at,
            oi.production_completed_at,

            oi.updated_at

          FROM order_items oi

          INNER JOIN orders o
            ON o.id = oi.order_id

          INNER JOIN customers c
            ON c.id = o.customer_id

          LEFT JOIN deliveries d
            ON d.order_id = o.id

          WHERE
            o.completed_at IS NULL
            AND d.delivery_status IS DISTINCT FROM 'DELIVERED'

          ORDER BY
            oi.updated_at DESC,
            oi.id DESC

          LIMIT 10
        ) AS monitored
      ) AS production_items,

      /**
       * 6. Lima jadwal pengiriman yang akan datang.
       *
       * Hanya menampilkan jadwal hari ini dan masa depan.
       * Pengiriman terlambat ditampilkan secara terpisah.
       */
      (
        SELECT
          COALESCE(
            JSONB_AGG(
              JSONB_BUILD_OBJECT(
                'id',
                upcoming.id::TEXT,

                'order_id',
                upcoming.order_id::TEXT,

                'order_code',
                upcoming.order_code,

                'customer_name',
                upcoming.customer_name,

                'scheduled_date',
                upcoming.scheduled_date,

                'delivery_address',
                upcoming.delivery_address,

                'delivery_status',
                upcoming.delivery_status,

                'delivery_status_label',
                CASE upcoming.delivery_status
                  WHEN 'READY_TO_SHIP'
                    THEN 'Siap Dikirim'

                  WHEN 'IN_TRANSIT'
                    THEN 'Dalam Pengiriman'

                  ELSE 'Tidak Diketahui'
                END,

                'days_until_scheduled',
                upcoming.days_until_scheduled
              )
              ORDER BY
                upcoming.scheduled_date ASC,
                upcoming.id ASC
            ),

            '[]'::JSONB
          )

        FROM (
          SELECT
            d.id,
            d.order_id,

            o.order_code,
            c.customer_name,

            d.scheduled_date,
            d.delivery_address,
            d.delivery_status,

            (
              d.scheduled_date - CURRENT_DATE
            )::INTEGER AS days_until_scheduled

          FROM deliveries d

          INNER JOIN orders o
            ON o.id = d.order_id

          INNER JOIN customers c
            ON c.id = o.customer_id

          WHERE
            d.delivery_status IN (
              'READY_TO_SHIP',
              'IN_TRANSIT'
            )
            AND d.scheduled_date >= CURRENT_DATE

          ORDER BY
            d.scheduled_date ASC,
            d.id ASC

          LIMIT 5
        ) AS upcoming
      ) AS upcoming_deliveries,

      /**
       * 7. Lima pengiriman yang terlambat.
       */
      (
        SELECT
          COALESCE(
            JSONB_AGG(
              JSONB_BUILD_OBJECT(
                'id',
                overdue.id::TEXT,

                'order_id',
                overdue.order_id::TEXT,

                'order_code',
                overdue.order_code,

                'customer_name',
                overdue.customer_name,

                'scheduled_date',
                overdue.scheduled_date,

                'delivery_address',
                overdue.delivery_address,

                'delivery_status',
                overdue.delivery_status,

                'delivery_status_label',
                CASE overdue.delivery_status
                  WHEN 'READY_TO_SHIP'
                    THEN 'Belum Dikirim'

                  WHEN 'IN_TRANSIT'
                    THEN 'Dalam Pengiriman'

                  ELSE 'Tidak Diketahui'
                END,

                'overdue_days',
                overdue.overdue_days
              )
              ORDER BY
                overdue.scheduled_date ASC,
                overdue.id ASC
            ),

            '[]'::JSONB
          )

        FROM (
          SELECT
            d.id,
            d.order_id,

            o.order_code,
            c.customer_name,

            d.scheduled_date,
            d.delivery_address,
            d.delivery_status,

            (
              CURRENT_DATE - d.scheduled_date
            )::INTEGER AS overdue_days

          FROM deliveries d

          INNER JOIN orders o
            ON o.id = d.order_id

          INNER JOIN customers c
            ON c.id = o.customer_id

          WHERE
            d.delivery_status IN (
              'READY_TO_SHIP',
              'IN_TRANSIT'
            )
            AND d.scheduled_date < CURRENT_DATE

          ORDER BY
            d.scheduled_date ASC,
            d.id ASC

          LIMIT 5
        ) AS overdue
      ) AS overdue_deliveries,

      /**
       * 8. Pesanan sudah terkirim tetapi belum
       * dikonfirmasi selesai oleh Admin.
       */
      (
        SELECT
          COALESCE(
            JSONB_AGG(
              JSONB_BUILD_OBJECT(
                'order_id',
                pending.id::TEXT,

                'order_code',
                pending.order_code,

                'customer_name',
                pending.customer_name,

                'delivery_id',
                pending.delivery_id::TEXT,

                'scheduled_date',
                pending.scheduled_date,

                'delivered_at',
                pending.delivered_at,

                'delivery_status',
                pending.delivery_status
              )
              ORDER BY
                pending.delivered_at ASC NULLS LAST,
                pending.id ASC
            ),

            '[]'::JSONB
          )

        FROM (
          SELECT
            id,
            order_code,
            customer_name,
            delivery_id,
            scheduled_date,
            delivered_at,
            delivery_status

          FROM order_summary

          WHERE
            delivery_status = 'DELIVERED'
            AND completed_at IS NULL

          ORDER BY
            delivered_at ASC NULLS LAST,
            id ASC

          LIMIT 5
        ) AS pending
      ) AS pending_completion_orders,

      /**
       * Waktu pembuatan ringkasan Dashboard.
       */
      NOW() AS generated_at

    FROM order_statistics

    CROSS JOIN production_statistics;
  `;

  const result = await db.query(query);

  return result.rows[0];
}
