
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
 * Membuat error dari lapisan Repository.
 */
function createRepositoryError(
  message,
  code,
  statusCode,
) {
  const error = new Error(message);
  error.code = code;
  error.statusCode = statusCode;

  return error;
}

/**
 * Menyamakan format tanggal untuk perbandingan.
 *
 * PostgreSQL DATE umumnya dikembalikan sebagai string
 * YYYY-MM-DD oleh node-postgres.
 */
function normalizeDate(value) {
  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }

  return String(value).slice(0, 10);
}

/**
 * Memvalidasi perpindahan status pengiriman.
 *
 * READY_TO_SHIP -> IN_TRANSIT -> DELIVERED
 *
 * Status yang sama boleh dipertahankan.
 * Status tidak boleh mundur atau melompati tahapan.
 */
function validateDeliveryTransition(
  currentStatus,
  nextStatus,
) {
  const allowedTransitions = {
    READY_TO_SHIP: [
      'READY_TO_SHIP',
      'IN_TRANSIT',
    ],

    IN_TRANSIT: [
      'IN_TRANSIT',
      'DELIVERED',
    ],

    DELIVERED: [
      'DELIVERED',
    ],
  };

  if (
    !allowedTransitions[currentStatus]?.includes(nextStatus)
  ) {
    throw createRepositoryError(
      `Perubahan status pengiriman dari ${currentStatus} menjadi ${nextStatus} tidak diperbolehkan.`,
      'DELIVERY_STATUS_TRANSITION_INVALID',
      422,
    );
  }
}

/**
 * Memastikan tanggal dan alamat belum berubah
 * ketika pengiriman sudah atau akan memasuki
 * status IN_TRANSIT atau DELIVERED.
 *
 * Tanggal dan alamat hanya boleh diubah ketika
 * pengiriman masih berada dalam status READY_TO_SHIP
 * dan tetap berada dalam status tersebut.
 */
function validateDeliveryDetailsLock(
  currentDelivery,
  deliveryData,
) {
  const currentStatus = currentDelivery.delivery_status;
  const nextStatus = deliveryData.delivery_status;

  const detailsMustBeLocked =
    currentStatus !== 'READY_TO_SHIP' ||
    nextStatus !== 'READY_TO_SHIP';

  if (!detailsMustBeLocked) {
    return;
  }

  const currentDate = normalizeDate(
    currentDelivery.scheduled_date,
  );

  const nextDate = normalizeDate(
    deliveryData.scheduled_date,
  );

  const currentAddress = String(
    currentDelivery.delivery_address,
  ).trim();

  const nextAddress = String(
    deliveryData.delivery_address,
  ).trim();

  const dateChanged = currentDate !== nextDate;
  const addressChanged = currentAddress !== nextAddress;

  if (dateChanged || addressChanged) {
    throw createRepositoryError(
      'Tanggal dan alamat pengiriman tidak dapat diubah setelah pengiriman memasuki status IN_TRANSIT atau DELIVERED.',
      'DELIVERY_DETAILS_LOCKED',
      409,
    );
  }
}

/**
 * Mengambil seluruh data pengiriman,
 * termasuk informasi pesanan dan pelanggan.
 */
export async function findAllDeliveries() {
  const db = getDatabasePool();

  const query = `
    SELECT
      d.id,
      d.order_id,
      o.order_code,
      o.customer_id,
      c.customer_name,
      c.phone,
      d.scheduled_date,
      d.delivery_address,
      d.delivery_status,
      d.delivery_notes,
      d.delivered_at,
      d.created_at,
      d.updated_at,
      o.completed_at

    FROM deliveries d

    INNER JOIN orders o
      ON o.id = d.order_id

    INNER JOIN customers c
      ON c.id = o.customer_id

    ORDER BY
      d.scheduled_date ASC,
      d.id DESC;
  `;

  const result = await db.query(query);

  return result.rows;
}

/**
 * Mengambil detail pengiriman berdasarkan ID.
 */
export async function findDeliveryById(id) {
  const db = getDatabasePool();

  const query = `
    SELECT
      d.id,
      d.order_id,
      o.order_code,
      o.customer_id,
      c.customer_name,
      c.phone,
      c.address AS customer_address,
      o.target_delivery_date,
      o.completed_at,
      d.scheduled_date,
      d.delivery_address,
      d.delivery_status,
      d.delivery_notes,
      d.delivered_at,
      d.created_at,
      d.updated_at

    FROM deliveries d

    INNER JOIN orders o
      ON o.id = d.order_id

    INNER JOIN customers c
      ON c.id = o.customer_id

    WHERE d.id = $1;
  `;

  const result = await db.query(query, [id]);

  return result.rows[0] ?? null;
}

/**
 * Membuat jadwal pengiriman.
 *
 * Seluruh pemeriksaan dilakukan dalam satu transaksi:
 * 1. Mengunci pesanan.
 * 2. Memastikan pesanan belum selesai.
 * 3. Memastikan minimal satu produk tersedia.
 * 4. Memastikan seluruh produk READY_TO_SHIP.
 * 5. Membuat jadwal pengiriman.
 *
 * Penguncian orders menjadi titik sinkronisasi
 * dengan perubahan status produksi.
 */
export async function createDelivery(deliveryData) {
  const db = getDatabasePool();
  const client = await db.connect();

  try {
    await client.query('BEGIN');

    // Mengunci pesanan terlebih dahulu.
    const orderResult = await client.query(
      `
        SELECT
          id,
          completed_at
        FROM orders
        WHERE id = $1
        FOR UPDATE;
      `,
      [deliveryData.order_id],
    );

    if (orderResult.rows.length === 0) {
      throw createRepositoryError(
        'Pesanan tidak ditemukan.',
        'ORDER_NOT_FOUND',
        404,
      );
    }

    if (orderResult.rows[0].completed_at) {
      throw createRepositoryError(
        'Pesanan sudah selesai dan tidak dapat dijadwalkan kembali.',
        'ORDER_ALREADY_COMPLETED',
        422,
      );
    }

    // Menghitung total produk dan produk yang belum siap.
    const itemStatusResult = await client.query(
      `
        SELECT
          COUNT(*)::INTEGER AS total_items,

          COUNT(*) FILTER (
            WHERE production_status <> 'READY_TO_SHIP'
          )::INTEGER AS unready_items

        FROM order_items

        WHERE order_id = $1;
      `,
      [deliveryData.order_id],
    );

    const {
      total_items,
      unready_items,
    } = itemStatusResult.rows[0];

    if (total_items === 0) {
      throw createRepositoryError(
        'Pesanan belum memiliki produk.',
        'ORDER_HAS_NO_ITEMS',
        422,
      );
    }

    if (unready_items > 0) {
      throw createRepositoryError(
        'Seluruh produk harus selesai diproduksi sebelum pengiriman dijadwalkan.',
        'ORDER_ITEMS_NOT_READY',
        422,
      );
    }

    // Membuat pengiriman dengan status awal READY_TO_SHIP.
    const insertQuery = `
      INSERT INTO deliveries (
        order_id,
        scheduled_date,
        delivery_address,
        delivery_status,
        delivery_notes
      )
      VALUES (
        $1, $2, $3, 'READY_TO_SHIP', $4
      )

      RETURNING *;
    `;

    const values = [
      deliveryData.order_id,
      deliveryData.scheduled_date,
      deliveryData.delivery_address,
      deliveryData.delivery_notes ?? null,
    ];

    const deliveryResult = await client.query(
      insertQuery,
      values,
    );

    await client.query('COMMIT');

    return deliveryResult.rows[0];
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Memperbarui informasi dan status pengiriman.
 *
 * Pengamanan transaksi:
 * 1. Mengidentifikasi pesanan pemilik pengiriman.
 * 2. Mengunci baris pesanan.
 * 3. Mengunci dan membaca data pengiriman terbaru.
 * 4. Memastikan pesanan belum selesai.
 * 5. Memvalidasi transisi status.
 * 6. Memastikan tanggal dan alamat tidak berubah
 *    setelah pengiriman dimulai.
 * 7. Memperbarui data dalam satu transaksi.
 *
 * Catatan pengiriman tetap boleh diperbarui
 * selama pesanan belum dikonfirmasi selesai.
 */
export async function updateDeliveryById(
  id,
  deliveryData,
) {
  const db = getDatabasePool();
  const client = await db.connect();

  try {
    await client.query('BEGIN');

    // Mengidentifikasi pesanan pemilik pengiriman.
    const ownerResult = await client.query(
      `
        SELECT order_id
        FROM deliveries
        WHERE id = $1;
      `,
      [id],
    );

    if (ownerResult.rows.length === 0) {
      await client.query('COMMIT');
      return null;
    }

    const orderId = ownerResult.rows[0].order_id;

    // Mengunci pesanan terlebih dahulu.
    const orderResult = await client.query(
      `
        SELECT
          id,
          completed_at
        FROM orders
        WHERE id = $1
        FOR UPDATE;
      `,
      [orderId],
    );

    if (orderResult.rows.length === 0) {
      await client.query('COMMIT');
      return null;
    }

    if (orderResult.rows[0].completed_at) {
      throw createRepositoryError(
        'Pengiriman tidak dapat diubah karena pesanan sudah selesai.',
        'ORDER_ALREADY_COMPLETED',
        422,
      );
    }

    // Mengunci dan membaca data pengiriman terbaru.
    const deliveryResult = await client.query(
      `
        SELECT
          id,
          order_id,
          scheduled_date,
          delivery_address,
          delivery_status,
          delivery_notes,
          delivered_at
        FROM deliveries
        WHERE id = $1
          AND order_id = $2
        FOR UPDATE;
      `,
      [id, orderId],
    );

    if (deliveryResult.rows.length === 0) {
      await client.query('COMMIT');
      return null;
    }

    const currentDelivery = deliveryResult.rows[0];

    // Memvalidasi transisi status berdasarkan data terbaru.
    validateDeliveryTransition(
      currentDelivery.delivery_status,
      deliveryData.delivery_status,
    );

    // Mengunci tanggal dan alamat jika pengiriman
    // sudah atau akan memasuki IN_TRANSIT/DELIVERED.
    validateDeliveryDetailsLock(
      currentDelivery,
      deliveryData,
    );

    const updateQuery = `
      UPDATE deliveries
      SET
        scheduled_date = $1,
        delivery_address = $2,
        delivery_status = $3::VARCHAR,
        delivery_notes = $4,

        delivered_at = CASE
          WHEN $3::VARCHAR = 'DELIVERED'
            THEN COALESCE(delivered_at, NOW())
          ELSE delivered_at
        END,

        updated_at = NOW()

      WHERE id = $5
        AND order_id = $6

      RETURNING *;
    `;

    const values = [
      deliveryData.scheduled_date,
      deliveryData.delivery_address,
      deliveryData.delivery_status,
      deliveryData.delivery_notes ?? null,
      id,
      orderId,
    ];

    const updatedResult = await client.query(
      updateQuery,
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

/**
 * Mengonfirmasi penyelesaian pesanan.
 *
 * Syarat:
 * Status pengiriman harus DELIVERED.
 *
 * Penguncian dilakukan dengan urutan:
 * 1. Mengunci pesanan.
 * 2. Mengunci data pengiriman.
 * 3. Memastikan status DELIVERED.
 * 4. Mengisi orders.completed_at.
 *
 * Urutan ini sama dengan updateDeliveryById().
 */
export async function confirmOrderCompletion(orderId) {
  const db = getDatabasePool();
  const client = await db.connect();

  try {
    await client.query('BEGIN');

    // Mengunci pesanan terlebih dahulu.
    const orderResult = await client.query(
      `
        SELECT
          id,
          order_code,
          completed_at
        FROM orders
        WHERE id = $1
        FOR UPDATE;
      `,
      [orderId],
    );

    if (orderResult.rows.length === 0) {
      throw createRepositoryError(
        'Pesanan tidak ditemukan.',
        'ORDER_NOT_FOUND',
        404,
      );
    }

    // Mengunci data pengiriman setelah pesanan terkunci.
    const deliveryResult = await client.query(
      `
        SELECT
          id,
          order_id,
          delivery_status
        FROM deliveries
        WHERE order_id = $1
        FOR UPDATE;
      `,
      [orderId],
    );

    if (deliveryResult.rows.length === 0) {
      throw createRepositoryError(
        'Data pengiriman untuk pesanan ini tidak ditemukan.',
        'DELIVERY_NOT_FOUND',
        404,
      );
    }

    const delivery = deliveryResult.rows[0];

    if (delivery.delivery_status !== 'DELIVERED') {
      throw createRepositoryError(
        'Pesanan hanya dapat diselesaikan setelah pengiriman berstatus DELIVERED.',
        'DELIVERY_NOT_COMPLETED',
        422,
      );
    }

    // Konfirmasi penyelesaian bersifat idempotent.
    // Waktu yang sudah tersimpan tidak akan ditimpa.
    const updateResult = await client.query(
      `
        UPDATE orders
        SET
          completed_at = COALESCE(completed_at, NOW()),
          updated_at = NOW()

        WHERE id = $1

        RETURNING
          id,
          order_code,
          completed_at,
          updated_at;
      `,
      [orderId],
    );

    await client.query('COMMIT');

    return updateResult.rows[0];
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}
