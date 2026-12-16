
import {
  findAllDeliveries,
  findDeliveryById,
  createDelivery,
  updateDeliveryById,
  confirmOrderCompletion,
} from '../repositories/deliveries.repository.js';

import {
  assertAllowedFields,
} from '../utils/request.validator.js';

/**
 * Field yang diperbolehkan untuk membuat pengiriman.
 */
const CREATE_DELIVERY_FIELDS = [
  'order_id',
  'scheduled_date',
  'delivery_address',
  'delivery_notes',
];

/**
 * Field yang diperbolehkan untuk memperbarui pengiriman.
 */
const UPDATE_DELIVERY_FIELDS = [
  'scheduled_date',
  'delivery_address',
  'delivery_status',
  'delivery_notes',
];

/**
 * Membuat HTTP error untuk middleware Error Handler.
 */
function createHttpError(message, statusCode) {
  const error = new Error(message);
  error.statusCode = statusCode;

  return error;
}

/**
 * Memvalidasi ID BIGINT PostgreSQL.
 */
function validateId(value, fieldName) {
  let id;

  if (
    typeof value === 'number' &&
    Number.isSafeInteger(value)
  ) {
    id = String(value);
  } else if (typeof value === 'string') {
    id = value;
  }

  if (!id || !/^[1-9]\d*$/.test(id)) {
    throw createHttpError(
      `${fieldName} harus berupa bilangan bulat positif.`,
      400,
    );
  }

  if (BigInt(id) > 9223372036854775807n) {
    throw createHttpError(
      `${fieldName} melebihi batas yang diperbolehkan.`,
      400,
    );
  }

  return id;
}

/**
 * Memastikan payload merupakan objek.
 */
function validateObject(payload) {
  if (
    !payload ||
    typeof payload !== 'object' ||
    Array.isArray(payload)
  ) {
    throw createHttpError(
      'Data pengiriman harus berupa objek.',
      400,
    );
  }
}

/**
 * Memvalidasi tanggal dengan format YYYY-MM-DD.
 */
function validateDate(value, fieldName) {
  if (
    typeof value !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    throw createHttpError(
      `${fieldName} harus menggunakan format YYYY-MM-DD.`,
      400,
    );
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    throw createHttpError(
      `${fieldName} bukan tanggal yang valid.`,
      400,
    );
  }

  return value;
}

/**
 * Memvalidasi alamat tujuan pengiriman.
 */
function validateDeliveryAddress(value) {
  if (typeof value !== 'string') {
    throw createHttpError(
      'Alamat tujuan pengiriman wajib diisi.',
      400,
    );
  }

  const address = value.trim();

  if (!address) {
    throw createHttpError(
      'Alamat tujuan pengiriman tidak boleh kosong.',
      400,
    );
  }

  return address;
}

/**
 * Memvalidasi catatan pengiriman.
 */
function validateDeliveryNotes(value) {
  if (value === undefined || value === null) {
    return null;
  }

  if (typeof value !== 'string') {
    throw createHttpError(
      'Catatan pengiriman harus berupa teks.',
      400,
    );
  }

  return value.trim() || null;
}

/**
 * Memvalidasi data untuk membuat jadwal pengiriman.
 *
 * Whitelist:
 * - order_id
 * - scheduled_date
 * - delivery_address
 * - delivery_notes
 *
 * Status awal ditentukan Repository sebagai READY_TO_SHIP.
 */
function validateCreateDeliveryData(payload) {
  validateObject(payload);

  assertAllowedFields(
    payload,
    CREATE_DELIVERY_FIELDS,
    'Data pengiriman',
  );

  return {
    order_id: validateId(
      payload.order_id,
      'ID pesanan',
    ),

    scheduled_date: validateDate(
      payload.scheduled_date,
      'Tanggal pengiriman',
    ),

    delivery_address: validateDeliveryAddress(
      payload.delivery_address,
    ),

    delivery_notes: validateDeliveryNotes(
      payload.delivery_notes,
    ),
  };
}

/**
 * Memvalidasi data untuk memperbarui pengiriman.
 *
 * Whitelist:
 * - scheduled_date
 * - delivery_address
 * - delivery_status
 * - delivery_notes
 *
 * Endpoint PUT tetap membutuhkan seluruh field utama.
 */
function validateUpdateDeliveryData(payload) {
  validateObject(payload);

  assertAllowedFields(
    payload,
    UPDATE_DELIVERY_FIELDS,
    'Data pengiriman',
  );

  const validStatuses = [
    'READY_TO_SHIP',
    'IN_TRANSIT',
    'DELIVERED',
  ];

  if (!validStatuses.includes(payload.delivery_status)) {
    throw createHttpError(
      'Status pengiriman tidak valid.',
      400,
    );
  }

  return {
    scheduled_date: validateDate(
      payload.scheduled_date,
      'Tanggal pengiriman',
    ),

    delivery_address: validateDeliveryAddress(
      payload.delivery_address,
    ),

    delivery_status: payload.delivery_status,

    delivery_notes: validateDeliveryNotes(
      payload.delivery_notes,
    ),
  };
}

/**
 * Mengambil seluruh daftar pengiriman.
 */
export async function getAllDeliveries() {
  return findAllDeliveries();
}

/**
 * Mengambil detail pengiriman berdasarkan ID.
 */
export async function getDeliveryById(id) {
  const validId = validateId(
    id,
    'ID pengiriman',
  );

  const delivery = await findDeliveryById(validId);

  if (!delivery) {
    throw createHttpError(
      'Data pengiriman tidak ditemukan.',
      404,
    );
  }

  return delivery;
}

/**
 * Membuat jadwal pengiriman baru.
 *
 * Repository memastikan:
 * - Pesanan tersedia.
 * - Pesanan belum selesai.
 * - Pesanan memiliki produk.
 * - Seluruh produk sudah READY_TO_SHIP.
 * - Pesanan belum memiliki pengiriman.
 */
export async function createNewDelivery(payload) {
  const deliveryData = validateCreateDeliveryData(payload);

  try {
    return await createDelivery(deliveryData);
  } catch (error) {
    if (error.code === 'ORDER_NOT_FOUND') {
      throw createHttpError(
        'Pesanan tidak ditemukan.',
        404,
      );
    }

    if (error.code === 'ORDER_ALREADY_COMPLETED') {
      throw createHttpError(
        'Pesanan sudah selesai dan tidak dapat dijadwalkan kembali.',
        422,
      );
    }

    if (error.code === 'ORDER_HAS_NO_ITEMS') {
      throw createHttpError(
        'Pesanan belum memiliki produk.',
        422,
      );
    }

    if (error.code === 'ORDER_ITEMS_NOT_READY') {
      throw createHttpError(
        error.message,
        422,
      );
    }

    if (error.code === '23505') {
      throw createHttpError(
        'Pesanan ini sudah memiliki jadwal pengiriman.',
        409,
      );
    }

    throw error;
  }
}

/**
 * Memperbarui informasi atau status pengiriman.
 *
 * Aturan:
 * - READY_TO_SHIP: tanggal dan alamat masih dapat diubah.
 * - IN_TRANSIT: tanggal dan alamat tidak dapat diubah.
 * - DELIVERED: tanggal dan alamat tidak dapat diubah.
 * - Catatan tetap dapat diperbarui selama pesanan
 *   belum dikonfirmasi selesai.
 *
 * Repository melakukan pemeriksaan akhir di dalam transaksi.
 */
export async function updateExistingDelivery(id, payload) {
  const validId = validateId(
    id,
    'ID pengiriman',
  );

  const deliveryData = validateUpdateDeliveryData(payload);

  // Pemeriksaan awal keberadaan data.
  const existingDelivery = await findDeliveryById(
    validId,
  );

  if (!existingDelivery) {
    throw createHttpError(
      'Data pengiriman tidak ditemukan.',
      404,
    );
  }

  if (existingDelivery.completed_at) {
    throw createHttpError(
      'Pengiriman tidak dapat diubah karena pesanan sudah selesai.',
      422,
    );
  }

  try {
    const updatedDelivery = await updateDeliveryById(
      validId,
      deliveryData,
    );

    if (!updatedDelivery) {
      throw createHttpError(
        'Data pengiriman tidak ditemukan.',
        404,
      );
    }

    return updatedDelivery;
  } catch (error) {
    if (error.code === 'ORDER_ALREADY_COMPLETED') {
      throw createHttpError(
        'Pengiriman tidak dapat diubah karena pesanan sudah selesai.',
        422,
      );
    }

    if (error.code === 'DELIVERY_STATUS_TRANSITION_INVALID') {
      throw createHttpError(
        error.message,
        422,
      );
    }

    if (error.code === 'DELIVERY_DETAILS_LOCKED') {
      throw createHttpError(
        error.message,
        409,
      );
    }

    if (error.code === 'DELIVERY_NOT_FOUND') {
      throw createHttpError(
        'Data pengiriman tidak ditemukan.',
        404,
      );
    }

    throw error;
  }
}

/**
 * Mengonfirmasi penyelesaian pesanan.
 *
 * Konfirmasi hanya dapat dilakukan ketika pengiriman
 * sudah berstatus DELIVERED.
 *
 * Repository mengelola penguncian dan transaksi database.
 *
 * Endpoint ini tidak membutuhkan request body.
 */
export async function completeOrder(orderId) {
  const validOrderId = validateId(
    orderId,
    'ID pesanan',
  );

  try {
    return await confirmOrderCompletion(validOrderId);
  } catch (error) {
    if (error.code === 'ORDER_NOT_FOUND') {
      throw createHttpError(
        'Pesanan tidak ditemukan.',
        404,
      );
    }

    if (error.code === 'DELIVERY_NOT_FOUND') {
      throw createHttpError(
        'Data pengiriman untuk pesanan ini tidak ditemukan.',
        404,
      );
    }

    if (error.code === 'DELIVERY_NOT_COMPLETED') {
      throw createHttpError(
        error.message,
        422,
      );
    }

    throw error;
  }
}
