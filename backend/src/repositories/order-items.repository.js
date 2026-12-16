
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
function createRepositoryError(message, code, statusCode) {
  const error = new Error(message);
  error.code = code;
  error.statusCode = statusCode;

  return error;
}

/**
 * Membandingkan nilai spesifikasi.
 * Nilai NUMERIC PostgreSQL seperti "3.00"
 * dianggap sama dengan angka 3.
 */
function areValuesEqual(field, firstValue, secondValue) {
  if (firstValue === null || firstValue === undefined) {
    return secondValue === null || secondValue === undefined;
  }

  if (secondValue === null || secondValue === undefined) {
    return false;
  }

  const numericFields = [
    'length_cm',
    'width_cm',
    'height_cm',
    'quantity',
  ];

  if (numericFields.includes(field)) {
    return Number(firstValue) === Number(secondValue);
  }

  return String(firstValue) === String(secondValue);
}

/**
 * Mengambil seluruh produk berdasarkan ID pesanan.
 */
export async function findOrderItemsByOrderId(orderId) {
  const db = getDatabasePool();

  const query = `
    SELECT
      id,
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
      reference_notes,
      production_status,
      production_notes,
      production_started_at,
      production_completed_at,
      ml_inputs,
      ml_prediction,
      created_at,
      updated_at
    FROM order_items
    WHERE order_id = $1
    ORDER BY id ASC;
  `;

  const result = await db.query(query, [orderId]);

  return result.rows;
}

/**
 * Mengambil detail produk berdasarkan ID.
 */
export async function findOrderItemById(id) {
  const db = getDatabasePool();

  const query = `
    SELECT
      oi.id,
      oi.order_id,
      o.order_code,
      oi.product_name,
      oi.product_description,
      oi.material_description,
      oi.length_cm,
      oi.width_cm,
      oi.height_cm,
      oi.quantity,
      oi.reference_image_url,
      oi.reference_image_name,
      oi.reference_notes,
      oi.production_status,
      oi.production_notes,
      oi.production_started_at,
      oi.production_completed_at,
      oi.ml_inputs,
      oi.ml_prediction,
      oi.created_at,
      oi.updated_at
    FROM order_items oi
    INNER JOIN orders o
      ON o.id = oi.order_id
    WHERE oi.id = $1;
  `;

  const result = await db.query(query, [id]);

  return result.rows[0] ?? null;
}

/**
 * Menambahkan produk baru ke dalam pesanan.
 *
 * Penguncian pesanan menyinkronkan proses penambahan produk
 * dengan perubahan produksi dan pembuatan jadwal pengiriman.
 */
export async function createOrderItem(orderId, itemData) {
  const db = getDatabasePool();
  const client = await db.connect();

  try {
    await client.query('BEGIN');

    // Mengunci pesanan sebelum melakukan pemeriksaan.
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
      throw createRepositoryError(
        'Pesanan tidak ditemukan.',
        'ORDER_NOT_FOUND',
        404,
      );
    }

    if (orderResult.rows[0].completed_at) {
      throw createRepositoryError(
        'Produk tidak dapat ditambahkan karena pesanan sudah selesai.',
        'ORDER_ALREADY_COMPLETED',
        422,
      );
    }

    // Memastikan belum ada produk yang memulai produksi.
    const productionCheck = await client.query(
      `
        SELECT EXISTS (
          SELECT 1
          FROM order_items
          WHERE order_id = $1
            AND production_status <> 'NEW'
        ) AS production_started;
      `,
      [orderId],
    );

    if (productionCheck.rows[0].production_started) {
      throw createRepositoryError(
        'Produk baru tidak dapat ditambahkan setelah produksi pesanan dimulai.',
        'ORDER_PRODUCTION_ALREADY_STARTED',
        422,
      );
    }

    const query = `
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
        reference_notes,
        production_status,
        production_notes
      )
      VALUES (
        $1, $2, $3, $4, $5, $6, $7,
        $8, $9, $10, $11, 'NEW', $12
      )
      RETURNING *;
    `;

    const values = [
      orderId,
      itemData.product_name,
      itemData.product_description ?? null,
      itemData.material_description ?? null,
      itemData.length_cm ?? null,
      itemData.width_cm ?? null,
      itemData.height_cm ?? null,
      itemData.quantity,
      itemData.reference_image_url ?? null,
      itemData.reference_image_name ?? null,
      itemData.reference_notes ?? null,
      itemData.production_notes ?? null,
    ];

    const result = await client.query(query, values);

    await client.query('COMMIT');

    return result.rows[0];
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Memperbarui spesifikasi produk atau status produksinya.
 *
 * providedFields berisi field asli dari payload request.
 * Hal ini mencegah nilai lama dari Service menimpa nilai
 * terbaru yang sudah tersimpan di database.
 */
export async function updateOrderItemById(
  id,
  itemData,
  providedFields = Object.keys(itemData),
) {
  const db = getDatabasePool();
  const client = await db.connect();

  try {
    await client.query('BEGIN');

    // Mengidentifikasi pesanan pemilik produk.
    const ownerResult = await client.query(
      `
        SELECT order_id
        FROM order_items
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
        'Produk tidak dapat diubah karena pesanan sudah selesai.',
        'ORDER_ALREADY_COMPLETED',
        422,
      );
    }

    // Mengunci dan membaca kondisi produk terbaru.
    const itemResult = await client.query(
      `
        SELECT *
        FROM order_items
        WHERE id = $1
          AND order_id = $2
        FOR UPDATE;
      `,
      [id, orderId],
    );

    if (itemResult.rows.length === 0) {
      await client.query('COMMIT');
      return null;
    }

    const currentItem = itemResult.rows[0];
    const requestFields = new Set(providedFields);

    // Field yang tidak dikirim menggunakan nilai terbaru DB.
    const getUpdatedValue = (field) => {
      return requestFields.has(field)
        ? itemData[field]
        : currentItem[field];
    };

    const updatedData = {
      product_name: getUpdatedValue('product_name'),
      product_description: getUpdatedValue('product_description'),
      material_description: getUpdatedValue('material_description'),
      length_cm: getUpdatedValue('length_cm'),
      width_cm: getUpdatedValue('width_cm'),
      height_cm: getUpdatedValue('height_cm'),
      quantity: getUpdatedValue('quantity'),
      reference_image_url: getUpdatedValue('reference_image_url'),
      reference_image_name: getUpdatedValue('reference_image_name'),
      reference_notes: getUpdatedValue('reference_notes'),
      production_status: getUpdatedValue('production_status'),
      production_notes: getUpdatedValue('production_notes'),
    };

    // Pemeriksaan dasar terhadap data setelah penggabungan.
    if (
      !updatedData.product_name ||
      !Number.isInteger(Number(updatedData.quantity)) ||
      Number(updatedData.quantity) < 1
    ) {
      throw createRepositoryError(
        'Data nama atau jumlah produk tidak valid.',
        'ORDER_ITEM_DATA_INVALID',
        422,
      );
    }

    // Validasi ulang transisi status berdasarkan kondisi terbaru.
    const allowedTransitions = {
      NEW: ['NEW', 'IN_PRODUCTION'],
      IN_PRODUCTION: [
        'IN_PRODUCTION',
        'READY_TO_SHIP',
      ],
      READY_TO_SHIP: ['READY_TO_SHIP'],
    };

    if (
      !allowedTransitions[currentItem.production_status]
        ?.includes(updatedData.production_status)
    ) {
      throw createRepositoryError(
        `Perubahan status produksi dari ${currentItem.production_status} menjadi ${updatedData.production_status} tidak diperbolehkan.`,
        'PRODUCTION_STATUS_TRANSITION_INVALID',
        422,
      );
    }

    // Spesifikasi tidak boleh berubah setelah produksi dimulai.
    const specificationFields = [
      'product_name',
      'product_description',
      'material_description',
      'length_cm',
      'width_cm',
      'height_cm',
      'quantity',
      'reference_image_url',
      'reference_image_name',
      'reference_notes',
    ];

    const specificationChanged = specificationFields.some(
      (field) =>
        !areValuesEqual(
          field,
          updatedData[field],
          currentItem[field],
        ),
    );

    if (
      specificationChanged &&
      currentItem.production_status !== 'NEW'
    ) {
      throw createRepositoryError(
        'Spesifikasi produk tidak dapat diubah setelah proses produksi dimulai.',
        'ORDER_ITEM_SPECIFICATION_LOCKED',
        422,
      );
    }

    const query = `
      UPDATE order_items
      SET
        product_name = $1,
        product_description = $2,
        material_description = $3,
        length_cm = $4,
        width_cm = $5,
        height_cm = $6,
        quantity = $7,
        reference_image_url = $8,
        reference_image_name = $9,
        reference_notes = $10,
        production_status = $11::VARCHAR,
        production_notes = $12,

        production_started_at = CASE
          WHEN $11::VARCHAR = 'IN_PRODUCTION'
            THEN COALESCE(production_started_at, NOW())
          ELSE production_started_at
        END,

        production_completed_at = CASE
          WHEN $11::VARCHAR = 'READY_TO_SHIP'
            THEN COALESCE(production_completed_at, NOW())
          ELSE production_completed_at
        END,

        updated_at = NOW()

      WHERE id = $13
        AND order_id = $14

      RETURNING *;
    `;

    const values = [
      updatedData.product_name,
      updatedData.product_description ?? null,
      updatedData.material_description ?? null,
      updatedData.length_cm ?? null,
      updatedData.width_cm ?? null,
      updatedData.height_cm ?? null,
      updatedData.quantity,
      updatedData.reference_image_url ?? null,
      updatedData.reference_image_name ?? null,
      updatedData.reference_notes ?? null,
      updatedData.production_status,
      updatedData.production_notes ?? null,
      id,
      orderId,
    ];

    const updatedResult = await client.query(query, values);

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
 * Menghapus produk dari pesanan.
 *
 * Validasi dan penghapusan dilakukan dalam satu transaksi.
 * Pesanan dikunci agar proses penghapusan tersinkronisasi
 * dengan perubahan produksi dan pembuatan pengiriman.
 */
export async function deleteOrderItemById(id) {
  const db = getDatabasePool();
  const client = await db.connect();

  try {
    await client.query('BEGIN');

    // Mengidentifikasi pesanan pemilik produk.
    const ownerResult = await client.query(
      `
        SELECT order_id
        FROM order_items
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
        'Produk tidak dapat dihapus karena pesanan sudah selesai.',
        'ORDER_ALREADY_COMPLETED',
        422,
      );
    }

    // Mengunci dan membaca status produk terbaru.
    const itemResult = await client.query(
      `
        SELECT
          id,
          order_id,
          production_status,
          reference_image_storage_key
        FROM order_items
        WHERE id = $1
          AND order_id = $2
        FOR UPDATE;
      `,
      [id, orderId],
    );

    if (itemResult.rows.length === 0) {
      await client.query('COMMIT');
      return null;
    }

    if (itemResult.rows[0].production_status !== 'NEW') {
      throw createRepositoryError(
        'Produk yang sudah memasuki proses produksi tidak dapat dihapus.',
        'ORDER_ITEM_PRODUCTION_STARTED',
        422,
      );
    }

    // Memastikan pesanan masih memiliki minimal satu produk.
    const countResult = await client.query(
      `
        SELECT COUNT(*)::INTEGER AS item_count
        FROM order_items
        WHERE order_id = $1;
      `,
      [orderId],
    );

    if (countResult.rows[0].item_count <= 1) {
      throw createRepositoryError(
        'Produk tidak dapat dihapus karena setiap pesanan harus memiliki minimal satu produk.',
        'ORDER_MINIMUM_ITEM',
        422,
      );
    }

    const deleteResult = await client.query(
      `
        DELETE FROM order_items
        WHERE id = $1
          AND order_id = $2
        RETURNING id, order_id;
      `,
      [id, orderId],
    );

    await client.query('COMMIT');

    return deleteResult.rows[0]
      ? {
          ...deleteResult.rows[0],
          reference_image_storage_key:
            itemResult.rows[0].reference_image_storage_key,
        }
      : null;
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}


/**
 * Mengambil metadata penyimpanan foto tanpa mengekspos storage key
 * pada response API produk biasa.
 */
export async function findOrderItemReferenceImageById(id) {
  const db = getDatabasePool();
  const result = await db.query(
    `
      SELECT
        id,
        order_id,
        reference_image_url,
        reference_image_name,
        reference_image_storage_key
      FROM order_items
      WHERE id = $1;
    `,
    [id],
  );

  return result.rows[0] ?? null;
}

/**
 * Memperbarui foto dalam transaksi dengan penguncian pesanan dan produk.
 * Mengembalikan storage key sebelumnya untuk dibersihkan setelah COMMIT.
 */
export async function replaceOrderItemReferenceImageById(
  id,
  imageData,
) {
  const db = getDatabasePool();
  const client = await db.connect();

  try {
    await client.query('BEGIN');

    const ownerResult = await client.query(
      'SELECT order_id FROM order_items WHERE id = $1;',
      [id],
    );

    if (ownerResult.rows.length === 0) {
      await client.query('COMMIT');
      return null;
    }

    const orderId = ownerResult.rows[0].order_id;
    const orderResult = await client.query(
      'SELECT id, completed_at FROM orders WHERE id = $1 FOR UPDATE;',
      [orderId],
    );

    if (orderResult.rows.length === 0) {
      await client.query('COMMIT');
      return null;
    }

    if (orderResult.rows[0].completed_at) {
      throw createRepositoryError(
        'Foto tidak dapat diubah karena pesanan sudah selesai.',
        'ORDER_ALREADY_COMPLETED',
        422,
      );
    }

    const itemResult = await client.query(
      `
        SELECT reference_image_storage_key, production_status
        FROM order_items
        WHERE id = $1 AND order_id = $2
        FOR UPDATE;
      `,
      [id, orderId],
    );

    if (itemResult.rows.length === 0) {
      await client.query('COMMIT');
      return null;
    }

    if (itemResult.rows[0].production_status !== 'NEW') {
      throw createRepositoryError(
        'Foto referensi tidak dapat diubah setelah produksi dimulai.',
        'ORDER_ITEM_SPECIFICATION_LOCKED',
        422,
      );
    }

    const previousStorageKey = itemResult.rows[0]
      .reference_image_storage_key;

    const updateResult = await client.query(
      `
        UPDATE order_items
        SET
          reference_image_url = $1,
          reference_image_name = $2,
          reference_image_storage_key = $3,
          updated_at = NOW()
        WHERE id = $4 AND order_id = $5
        RETURNING
          id,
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
          reference_notes,
          production_status,
          production_notes,
          production_started_at,
          production_completed_at,
          created_at,
          updated_at;
      `,
      [
        imageData.reference_image_url,
        imageData.reference_image_name,
        imageData.reference_image_storage_key,
        id,
        orderId,
      ],
    );

    await client.query('COMMIT');

    return {
      item: updateResult.rows[0] ?? null,
      previousStorageKey,
    };
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

/** Menghapus referensi foto dengan tetap mengunci pesanan dan produk. */
export async function clearOrderItemReferenceImageById(id) {
  const db = getDatabasePool();
  const client = await db.connect();

  try {
    await client.query('BEGIN');

    const ownerResult = await client.query(
      'SELECT order_id FROM order_items WHERE id = $1;',
      [id],
    );

    if (ownerResult.rows.length === 0) {
      await client.query('COMMIT');
      return null;
    }

    const orderId = ownerResult.rows[0].order_id;
    const orderResult = await client.query(
      'SELECT id, completed_at FROM orders WHERE id = $1 FOR UPDATE;',
      [orderId],
    );

    if (orderResult.rows.length === 0) {
      await client.query('COMMIT');
      return null;
    }

    if (orderResult.rows[0].completed_at) {
      throw createRepositoryError(
        'Foto tidak dapat dihapus karena pesanan sudah selesai.',
        'ORDER_ALREADY_COMPLETED',
        422,
      );
    }

    const itemResult = await client.query(
      `
        SELECT reference_image_storage_key, production_status
        FROM order_items
        WHERE id = $1 AND order_id = $2
        FOR UPDATE;
      `,
      [id, orderId],
    );

    if (itemResult.rows.length === 0) {
      await client.query('COMMIT');
      return null;
    }

    if (itemResult.rows[0].production_status !== 'NEW') {
      throw createRepositoryError(
        'Foto referensi tidak dapat dihapus setelah produksi dimulai.',
        'ORDER_ITEM_SPECIFICATION_LOCKED',
        422,
      );
    }

    const previousStorageKey = itemResult.rows[0]
      .reference_image_storage_key;

    await client.query(
      `
        UPDATE order_items
        SET
          reference_image_url = NULL,
          reference_image_name = NULL,
          reference_image_storage_key = NULL,
          updated_at = NOW()
        WHERE id = $1 AND order_id = $2;
      `,
      [id, orderId],
    );

    await client.query('COMMIT');

    return {
      id: String(id),
      previousStorageKey,
    };
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Menyimpan isian dan hasil estimasi kompleksitas pada satu produk.
 *
 * Kolom ini bukan spesifikasi produksi, sehingga tidak ikut aturan
 * penguncian spesifikasi dan tidak mengubah updated_at.
 */
export async function saveOrderItemComplexity(
  id,
  mlInputs,
  mlPrediction,
) {
  const db = getDatabasePool();

  const query = `
    UPDATE order_items
    SET
      ml_inputs = $1::JSONB,
      ml_prediction = $2::JSONB
    WHERE id = $3
    RETURNING id, order_id, ml_inputs, ml_prediction;
  `;

  const result = await db.query(query, [
    JSON.stringify(mlInputs),
    JSON.stringify(mlPrediction),
    id,
  ]);

  return result.rows[0] ?? null;
}
