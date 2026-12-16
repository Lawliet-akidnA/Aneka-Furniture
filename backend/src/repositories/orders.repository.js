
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
 * Membuat error Repository dengan kode yang konsisten.
 */
function createRepositoryError(message, code) {
  const error = new Error(message);
  error.code = code;

  return error;
}

/**
 * Mengambil seluruh pesanan beserta:
 * - Informasi pelanggan.
 * - Jumlah seluruh produk.
 * - Jumlah produk berdasarkan status produksi.
 * - Status keseluruhan produksi pesanan.
 *
 * Status keseluruhan dihitung berdasarkan seluruh produk:
 *
 * Semua NEW           -> NEW
 * Semua READY_TO_SHIP -> READY_TO_SHIP
 * Kondisi lainnya     -> IN_PROGRESS
 */
export async function findAllOrders() {
  const db = getDatabasePool();

  const query = `
    WITH item_summary AS (
      SELECT
        order_id,

        COUNT(*)::INTEGER AS item_count,

        COUNT(*) FILTER (
          WHERE production_status = 'NEW'
        )::INTEGER AS new_item_count,

        COUNT(*) FILTER (
          WHERE production_status = 'IN_PRODUCTION'
        )::INTEGER AS in_production_item_count,

        COUNT(*) FILTER (
          WHERE production_status = 'READY_TO_SHIP'
        )::INTEGER AS ready_to_ship_item_count,

        CASE
          WHEN BOOL_AND(
            production_status = 'NEW'
          )
            THEN 'NEW'

          WHEN BOOL_AND(
            production_status = 'READY_TO_SHIP'
          )
            THEN 'READY_TO_SHIP'

          ELSE 'IN_PROGRESS'
        END AS overall_production_status

      FROM order_items

      GROUP BY order_id
    )

    SELECT
      o.id,
      o.order_code,
      o.customer_id,

      c.customer_name,
      c.phone,

      o.order_date,
      o.target_delivery_date,
      o.dp_amount,
      o.notes,
      o.completed_at,
      o.created_at,
      o.updated_at,

      COALESCE(
        item_summary.item_count,
        0
      )::INTEGER AS item_count,

      COALESCE(
        item_summary.new_item_count,
        0
      )::INTEGER AS new_item_count,

      COALESCE(
        item_summary.in_production_item_count,
        0
      )::INTEGER AS in_production_item_count,

      COALESCE(
        item_summary.ready_to_ship_item_count,
        0
      )::INTEGER AS ready_to_ship_item_count,

      item_summary.overall_production_status,

      CASE item_summary.overall_production_status
        WHEN 'NEW'
          THEN 'Pesanan Baru'

        WHEN 'IN_PROGRESS'
          THEN 'Dalam Proses Produksi'

        WHEN 'READY_TO_SHIP'
          THEN 'Siap Kirim'

        ELSE 'Belum Ada Produk'
      END AS overall_production_status_label

    FROM orders o

    INNER JOIN customers c
      ON c.id = o.customer_id

    LEFT JOIN item_summary
      ON item_summary.order_id = o.id

    ORDER BY
      o.created_at DESC,
      o.id DESC;
  `;

  const result = await db.query(query);

  return result.rows;
}

/**
 * Mengambil detail pesanan beserta:
 * - Informasi pelanggan.
 * - Ringkasan status produksi seluruh produk.
 * - Jumlah produk berdasarkan status.
 * - Seluruh detail produk.
 *
 * PENTING:
 * Ringkasan dan detail produk diambil dalam
 * SATU SQL STATEMENT.
 *
 * PostgreSQL menggunakan satu snapshot statement,
 * sehingga keduanya tidak membaca kondisi database
 * dari waktu yang berbeda.
 *
 * Item disusun sebagai JSONB agar tetap menjadi
 * properti array pada response Service.
 */
export async function findOrderById(id) {
  const db = getDatabasePool();

  const query = `
    WITH item_summary AS (
      SELECT
        order_id,

        COUNT(*)::INTEGER AS item_count,

        COUNT(*) FILTER (
          WHERE production_status = 'NEW'
        )::INTEGER AS new_item_count,

        COUNT(*) FILTER (
          WHERE production_status = 'IN_PRODUCTION'
        )::INTEGER AS in_production_item_count,

        COUNT(*) FILTER (
          WHERE production_status = 'READY_TO_SHIP'
        )::INTEGER AS ready_to_ship_item_count,

        CASE
          WHEN BOOL_AND(
            production_status = 'NEW'
          )
            THEN 'NEW'

          WHEN BOOL_AND(
            production_status = 'READY_TO_SHIP'
          )
            THEN 'READY_TO_SHIP'

          ELSE 'IN_PROGRESS'
        END AS overall_production_status,

        JSONB_AGG(
          JSONB_BUILD_OBJECT(
            'id', id::TEXT,
            'order_id', order_id::TEXT,

            'product_name', product_name,
            'product_description', product_description,
            'material_description', material_description,

            'length_cm', length_cm::TEXT,
            'width_cm', width_cm::TEXT,
            'height_cm', height_cm::TEXT,

            'quantity', quantity,

            'reference_image_url', reference_image_url,
            'reference_image_name', reference_image_name,
            'reference_notes', reference_notes,

            'production_status', production_status,
            'production_notes', production_notes,

            'production_started_at', production_started_at,
            'production_completed_at', production_completed_at,

            'ml_inputs', ml_inputs,
            'ml_prediction', ml_prediction,

            'created_at', created_at,
            'updated_at', updated_at
          )
          ORDER BY id ASC
        ) AS items

      FROM order_items

      WHERE order_id = $1

      GROUP BY order_id
    )

    SELECT
      o.id,
      o.order_code,
      o.customer_id,

      c.customer_name,
      c.phone,
      c.address AS customer_address,

      o.order_date,
      o.target_delivery_date,
      o.dp_amount,
      o.notes,
      o.completed_at,
      o.created_at,
      o.updated_at,

      COALESCE(
        item_summary.item_count,
        0
      )::INTEGER AS item_count,

      COALESCE(
        item_summary.new_item_count,
        0
      )::INTEGER AS new_item_count,

      COALESCE(
        item_summary.in_production_item_count,
        0
      )::INTEGER AS in_production_item_count,

      COALESCE(
        item_summary.ready_to_ship_item_count,
        0
      )::INTEGER AS ready_to_ship_item_count,

      item_summary.overall_production_status,

      CASE item_summary.overall_production_status
        WHEN 'NEW'
          THEN 'Pesanan Baru'

        WHEN 'IN_PROGRESS'
          THEN 'Dalam Proses Produksi'

        WHEN 'READY_TO_SHIP'
          THEN 'Siap Kirim'

        ELSE 'Belum Ada Produk'
      END AS overall_production_status_label,

      COALESCE(
        item_summary.items,
        '[]'::JSONB
      ) AS items

    FROM orders o

    INNER JOIN customers c
      ON c.id = o.customer_id

    LEFT JOIN item_summary
      ON item_summary.order_id = o.id

    WHERE o.id = $1;
  `;

  const result = await db.query(
    query,
    [id],
  );

  return result.rows[0] ?? null;
}

/**
 * Membuat pesanan dan seluruh detail produknya
 * dalam satu transaksi PostgreSQL.
 */
export async function createOrderWithItems(orderData, items) {
  const db = getDatabasePool();
  const client = await db.connect();

  try {
    await client.query('BEGIN');

    // Menyimpan informasi utama pesanan.
    const orderQuery = `
      INSERT INTO orders (
        order_code,
        customer_id,
        order_date,
        target_delivery_date,
        dp_amount,
        notes
      )
      VALUES ($1, $2, $3, $4, $5, $6)

      RETURNING
        id,
        order_code,
        customer_id,
        order_date,
        target_delivery_date,
        dp_amount,
        notes,
        completed_at,
        created_at,
        updated_at;
    `;

    const orderValues = [
      orderData.order_code,
      orderData.customer_id,
      orderData.order_date,
      orderData.target_delivery_date,
      orderData.dp_amount,
      orderData.notes ?? null,
    ];

    const orderResult = await client.query(
      orderQuery,
      orderValues,
    );

    const order = orderResult.rows[0];

    // Menyimpan seluruh detail produk.
    const createdItems = [];

    const itemQuery = `
      INSERT INTO order_items (
        order_id,
        product_name,
        product_description,
        material_description,
        length_cm,
        width_cm,
        height_cm,
        quantity,
        reference_image_url,
        reference_image_name,
        reference_notes
      )
      VALUES (
        $1, $2, $3, $4, $5, $6,
        $7, $8, $9, $10, $11
      )

      RETURNING *;
    `;

    for (const item of items) {
      const itemValues = [
        order.id,
        item.product_name,
        item.product_description ?? null,
        item.material_description ?? null,
        item.length_cm ?? null,
        item.width_cm ?? null,
        item.height_cm ?? null,
        item.quantity,
        item.reference_image_url ?? null,
        item.reference_image_name ?? null,
        item.reference_notes ?? null,
      ];

      const itemResult = await client.query(
        itemQuery,
        itemValues,
      );

      createdItems.push(itemResult.rows[0]);
    }

    await client.query('COMMIT');

    return {
      ...order,
      items: createdItems,
    };
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Memperbarui informasi utama pesanan.
 *
 * Aturan:
 * 1. Pesanan dikunci menggunakan FOR UPDATE.
 * 2. Pesanan yang sudah selesai tidak boleh diperbarui.
 * 3. Pesanan yang sudah memiliki jadwal pengiriman
 *    tidak boleh diperbarui melalui modul Orders.
 * 4. Pemeriksaan dan UPDATE dilakukan dalam satu transaksi.
 */
export async function updateOrderById(id, orderData) {
  const db = getDatabasePool();
  const client = await db.connect();

  try {
    await client.query('BEGIN');

    // Mengunci pesanan sebelum melakukan pembaruan.
    const orderResult = await client.query(
      `
        SELECT
          id,
          completed_at
        FROM orders
        WHERE id = $1
        FOR UPDATE;
      `,
      [id],
    );

    if (orderResult.rows.length === 0) {
      throw createRepositoryError(
        'Pesanan tidak ditemukan.',
        'ORDER_NOT_FOUND',
      );
    }

    const order = orderResult.rows[0];

    // Pesanan yang sudah selesai tidak boleh diubah.
    if (order.completed_at) {
      throw createRepositoryError(
        'Pesanan sudah selesai dan tidak dapat diperbarui.',
        'ORDER_ALREADY_COMPLETED',
      );
    }

    // Memeriksa apakah pesanan sudah memiliki jadwal.
    // Penguncian dilakukan setelah baris orders terkunci.
    const deliveryResult = await client.query(
      `
        SELECT id
        FROM deliveries
        WHERE order_id = $1
        FOR UPDATE;
      `,
      [id],
    );

    if (deliveryResult.rows.length > 0) {
      throw createRepositoryError(
        'Pesanan sudah memiliki jadwal pengiriman. Informasi utama tidak dapat diubah melalui modul Orders.',
        'ORDER_ALREADY_SCHEDULED',
      );
    }

    const query = `
      UPDATE orders
      SET
        customer_id = $1,
        order_date = $2,
        target_delivery_date = $3,
        dp_amount = $4,
        notes = $5,
        updated_at = NOW()

      WHERE id = $6

      RETURNING
        id,
        order_code,
        customer_id,
        order_date,
        target_delivery_date,
        dp_amount,
        notes,
        completed_at,
        created_at,
        updated_at;
    `;

    const values = [
      orderData.customer_id,
      orderData.order_date,
      orderData.target_delivery_date,
      orderData.dp_amount,
      orderData.notes ?? null,
      id,
    ];

    const updatedResult = await client.query(
      query,
      values,
    );

    await client.query('COMMIT');

    return updatedResult.rows[0] ?? null;
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}
