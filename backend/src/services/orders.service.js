
import { randomUUID } from 'node:crypto';

import {
  findCustomerById,
} from '../repositories/customers.repository.js';

import {
  findAllOrders,
  findOrderById as findOrderRecord,
  createOrderWithItems,
  updateOrderById as updateOrderRecord,
} from '../repositories/orders.repository.js';

import {
  validateReferenceImageUrl,
} from '../utils/reference-image.validator.js';

import {
  assertAllowedFields,
} from '../utils/request.validator.js';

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
 * ID dikembalikan sebagai string agar tidak kehilangan presisi.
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
 * Memastikan payload berupa objek.
 */
function validateObject(payload, fieldName = 'Data') {
  if (
    !payload ||
    typeof payload !== 'object' ||
    Array.isArray(payload)
  ) {
    throw createHttpError(
      `${fieldName} harus berupa objek.`,
      400,
    );
  }
}

/**
 * Memvalidasi tanggal berformat YYYY-MM-DD.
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
 * Memastikan target pengiriman tidak lebih awal
 * daripada tanggal pesanan.
 */
function validateDeliveryDate(orderDate, targetDate) {
  if (targetDate < orderDate) {
    throw createHttpError(
      'Target tanggal pengiriman tidak boleh lebih awal dari tanggal pesanan.',
      400,
    );
  }
}

/**
 * Memvalidasi nominal DP untuk NUMERIC(14,2).
 * Nilai dikembalikan sebagai string agar presisi desimal terjaga.
 */
function validateDpAmount(value) {
  if (value === undefined) {
    return '0';
  }

  if (
    typeof value !== 'number' &&
    typeof value !== 'string'
  ) {
    throw createHttpError(
      'Nominal DP harus berupa angka.',
      400,
    );
  }

  const amount = String(value).trim();

  if (!/^\d{1,12}(\.\d{1,2})?$/.test(amount)) {
    throw createHttpError(
      'Nominal DP harus bernilai minimal 0 dan maksimal memiliki 2 angka desimal.',
      400,
    );
  }

  return amount;
}

/**
 * Memvalidasi teks opsional.
 */
function validateOptionalText(
  value,
  fieldName,
  maxLength = null,
) {
  if (value === undefined || value === null) {
    return null;
  }

  if (typeof value !== 'string') {
    throw createHttpError(
      `${fieldName} harus berupa teks.`,
      400,
    );
  }

  const normalized = value.trim();

  if (
    maxLength !== null &&
    normalized.length > maxLength
  ) {
    throw createHttpError(
      `${fieldName} maksimal ${maxLength} karakter.`,
      400,
    );
  }

  return normalized || null;
}

/**
 * Memvalidasi dimensi produk untuk NUMERIC(10,2).
 */
function validateDimension(value, fieldName) {
  if (
    value === undefined ||
    value === null ||
    value === ''
  ) {
    return null;
  }

  if (
    typeof value !== 'number' &&
    typeof value !== 'string'
  ) {
    throw createHttpError(
      `${fieldName} harus berupa angka.`,
      400,
    );
  }

  const dimension = String(value).trim();

  if (!/^\d{1,8}(\.\d{1,2})?$/.test(dimension)) {
    throw createHttpError(
      `${fieldName} tidak valid atau melebihi kapasitas NUMERIC(10,2).`,
      400,
    );
  }

  return dimension;
}

/**
 * Memvalidasi setiap produk dalam pesanan.
 *
 * Produk baru hanya menerima data spesifikasi.
 * Status produksi ditentukan oleh sistem sebagai NEW.
 */
function validateOrderItem(item, index) {
  const label = `Produk ke-${index + 1}`;

  assertAllowedFields(
    item,
    [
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
    ],
    label,
  );

  const productName = validateOptionalText(
    item.product_name,
    `${label}: product_name`,
    150,
  );

  if (!productName) {
    throw createHttpError(
      `${label}: nama produk wajib diisi.`,
      400,
    );
  }

  const quantity = item.quantity;

  if (
    !Number.isInteger(quantity) ||
    quantity < 1 ||
    quantity > 2147483647
  ) {
    throw createHttpError(
      `${label}: jumlah produk minimal 1 unit dan harus berupa bilangan bulat.`,
      400,
    );
  }

  return {
    product_name: productName,

    product_description: validateOptionalText(
      item.product_description,
      `${label}: product_description`,
    ),

    material_description: validateOptionalText(
      item.material_description,
      `${label}: material_description`,
    ),

    length_cm: validateDimension(
      item.length_cm,
      `${label}: length_cm`,
    ),

    width_cm: validateDimension(
      item.width_cm,
      `${label}: width_cm`,
    ),

    height_cm: validateDimension(
      item.height_cm,
      `${label}: height_cm`,
    ),

    quantity,

    reference_image_url: validateReferenceImageUrl(
      item.reference_image_url,
      `${label}: reference_image_url`,
    ),

    reference_image_name: validateOptionalText(
      item.reference_image_name,
      `${label}: reference_image_name`,
      255,
    ),

    reference_notes: validateOptionalText(
      item.reference_notes,
      `${label}: reference_notes`,
    ),
  };
}

/**
 * Memvalidasi data utama pesanan.
 *
 * Untuk pembuatan pesanan:
 * allowItems = true.
 *
 * Untuk pembaruan pesanan:
 * allowItems = false karena detail produk
 * dikelola melalui modul Order Items.
 */
function validateOrderData(
  payload,
  { allowItems = false } = {},
) {
  const allowedFields = [
    'customer_id',
    'order_date',
    'target_delivery_date',
    'dp_amount',
    'notes',
  ];

  if (allowItems) {
    allowedFields.push('items');
  }

  assertAllowedFields(
    payload,
    allowedFields,
    'Data pesanan',
  );

  const customerId = validateId(
    payload.customer_id,
    'ID pelanggan',
  );

  const orderDate = validateDate(
    payload.order_date,
    'Tanggal pesanan',
  );

  const targetDeliveryDate = validateDate(
    payload.target_delivery_date,
    'Target tanggal pengiriman',
  );

  validateDeliveryDate(
    orderDate,
    targetDeliveryDate,
  );

  return {
    customer_id: customerId,
    order_date: orderDate,
    target_delivery_date: targetDeliveryDate,
    dp_amount: validateDpAmount(payload.dp_amount),
    notes: validateOptionalText(
      payload.notes,
      'Catatan pesanan',
    ),
  };
}

/**
 * Memastikan pelanggan tersedia.
 */
async function ensureCustomerExists(customerId) {
  const customer = await findCustomerById(customerId);

  if (!customer) {
    throw createHttpError(
      'Pelanggan tidak ditemukan.',
      404,
    );
  }

  return customer;
}

/**
 * Membuat kode pesanan otomatis.
 *
 * Format:
 * ORD-YYYYMMDD-XXXXXXXXXXXX
 */
function generateOrderCode(orderDate) {
  const datePart = orderDate.replaceAll('-', '');

  const uniquePart = randomUUID()
    .replaceAll('-', '')
    .slice(0, 12)
    .toUpperCase();

  return `ORD-${datePart}-${uniquePart}`;
}

/**
 * Mengambil seluruh daftar pesanan.
 */
export async function getAllOrders() {
  return findAllOrders();
}

/**
 * Mengambil detail pesanan.
 */
export async function getOrderById(id) {
  const validId = validateId(
    id,
    'ID pesanan',
  );

  const order = await findOrderRecord(validId);

  if (!order) {
    throw createHttpError(
      'Pesanan tidak ditemukan.',
      404,
    );
  }

  return order;
}

/**
 * Membuat pesanan baru beserta minimal satu produk.
 *
 * Whitelist pesanan dan seluruh produk diperiksa
 * sebelum data diteruskan ke Repository.
 */
export async function createNewOrder(payload) {
  const orderData = validateOrderData(
    payload,
    { allowItems: true },
  );

  if (
    !Array.isArray(payload.items) ||
    payload.items.length < 1
  ) {
    throw createHttpError(
      'Pesanan harus memiliki minimal satu produk.',
      400,
    );
  }

  const items = payload.items.map(validateOrderItem);

  await ensureCustomerExists(orderData.customer_id);

  const orderCode = generateOrderCode(
    orderData.order_date,
  );

  try {
    return await createOrderWithItems(
      {
        ...orderData,
        order_code: orderCode,
      },
      items,
    );
  } catch (error) {
    if (error.code === '23505') {
      throw createHttpError(
        'Terjadi konflik nomor pesanan. Silakan ulangi permintaan.',
        409,
      );
    }

    if (error.code === '23503') {
      throw createHttpError(
        'Pelanggan yang dipilih tidak ditemukan.',
        404,
      );
    }

    throw error;
  }
}

/**
 * Memperbarui informasi utama pesanan.
 *
 * Detail produk tidak boleh dikirim melalui endpoint ini.
 * Pembaruan produk menggunakan modul Order Items.
 *
 * Pesanan yang sudah selesai atau sudah memiliki
 * jadwal pengiriman tidak dapat diperbarui.
 */
export async function updateExistingOrder(id, payload) {
  const validId = validateId(
    id,
    'ID pesanan',
  );

  const orderData = validateOrderData(payload);

  await ensureCustomerExists(
    orderData.customer_id,
  );

  try {
    const updatedOrder = await updateOrderRecord(
      validId,
      orderData,
    );

    if (!updatedOrder) {
      throw createHttpError(
        'Pesanan tidak ditemukan.',
        404,
      );
    }

    return findOrderRecord(validId);
  } catch (error) {
    if (error.code === 'ORDER_NOT_FOUND') {
      throw createHttpError(
        'Pesanan tidak ditemukan.',
        404,
      );
    }

    if (error.code === 'ORDER_ALREADY_COMPLETED') {
      throw createHttpError(
        'Pesanan sudah selesai dan tidak dapat diperbarui.',
        422,
      );
    }

    if (error.code === 'ORDER_ALREADY_SCHEDULED') {
      throw createHttpError(
        'Pesanan sudah memiliki jadwal pengiriman. Informasi utama tidak dapat diubah melalui modul Orders. Gunakan modul pengiriman untuk mengelola jadwal dan alamat tujuan.',
        409,
      );
    }

    if (error.statusCode) {
      throw error;
    }

    if (error.code === '23503') {
      throw createHttpError(
        'Pelanggan yang dipilih tidak ditemukan.',
        404,
      );
    }

    throw error;
  }
}
