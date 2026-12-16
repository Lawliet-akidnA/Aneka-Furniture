
import {
  findOrderById,
} from '../repositories/orders.repository.js';

import {
  findOrderItemsByOrderId,
  findOrderItemById,
  createOrderItem,
  updateOrderItemById,
  deleteOrderItemById,
  findOrderItemReferenceImageById,
  replaceOrderItemReferenceImageById,
  clearOrderItemReferenceImageById,
} from '../repositories/order-items.repository.js';

import {
  validateReferenceImageUrl,
} from '../utils/reference-image.validator.js';

import {
  assertAllowedFields,
} from '../utils/request.validator.js';

import {
  saveReferenceImage,
  readReferenceImage,
  deleteReferenceImage,
  getReferenceImageContentType,
} from '../utils/reference-image.storage.js';

/**
 * Field yang diperbolehkan saat menambahkan produk.
 *
 * Status produksi dan waktu produksi ditentukan sistem.
 */
const CREATE_ORDER_ITEM_FIELDS = [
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

/**
 * Field yang diperbolehkan saat memperbarui produk.
 */
const UPDATE_ORDER_ITEM_FIELDS = [
  'product_name',
  'product_description',
  'material_description',
  'length_cm',
  'width_cm',
  'height_cm',
  'quantity',
  'reference_notes',
  'production_status',
  'production_notes',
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
 * Memastikan payload berupa objek.
 */
function validateObject(payload) {
  if (
    !payload ||
    typeof payload !== 'object' ||
    Array.isArray(payload)
  ) {
    throw createHttpError(
      'Data produk harus berupa objek.',
      400,
    );
  }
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
 * Memvalidasi nama produk.
 */
function validateProductName(value) {
  const productName = validateOptionalText(
    value,
    'Nama produk',
    150,
  );

  if (!productName) {
    throw createHttpError(
      'Nama produk wajib diisi.',
      400,
    );
  }

  return productName;
}

/**
 * Memvalidasi jumlah produk.
 */
function validateQuantity(value) {
  if (
    !Number.isInteger(value) ||
    value < 1 ||
    value > 2147483647
  ) {
    throw createHttpError(
      'Jumlah produk minimal 1 unit dan harus berupa bilangan bulat.',
      400,
    );
  }

  return value;
}

/**
 * Memvalidasi ukuran produk NUMERIC(10,2).
 *
 * Ukuran boleh kosong, tetapi tidak boleh negatif.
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
      `${fieldName} tidak valid. Maksimal 8 angka sebelum dan 2 angka setelah desimal.`,
      400,
    );
  }

  return dimension;
}

/**
 * Memvalidasi dan menormalisasi spesifikasi produk.
 *
 * Mode create:
 * Produk baru otomatis berstatus NEW.
 *
 * Mode update:
 * Field yang tidak dikirim mempertahankan nilai lama.
 */
function validateOrderItemData(
  payload,
  existingItem = null,
) {
  validateObject(payload);

  const getValue = (field) => {
    return payload[field] !== undefined
      ? payload[field]
      : existingItem?.[field];
  };

  const productName = validateProductName(
    getValue('product_name'),
  );

  const quantity = validateQuantity(
    getValue('quantity'),
  );

  const statusValue = getValue('production_status');

  const productionStatus =
    statusValue === undefined ? 'NEW' : statusValue;

  const validStatuses = [
    'NEW',
    'IN_PRODUCTION',
    'READY_TO_SHIP',
  ];

  if (!validStatuses.includes(productionStatus)) {
    throw createHttpError(
      'Status produksi tidak valid.',
      400,
    );
  }

  return {
    product_name: productName,

    product_description: validateOptionalText(
      getValue('product_description'),
      'Deskripsi produk',
    ),

    material_description: validateOptionalText(
      getValue('material_description'),
      'Deskripsi bahan',
    ),

    length_cm: validateDimension(
      getValue('length_cm'),
      'Panjang produk',
    ),

    width_cm: validateDimension(
      getValue('width_cm'),
      'Lebar produk',
    ),

    height_cm: validateDimension(
      getValue('height_cm'),
      'Tinggi produk',
    ),

    quantity,

    reference_image_url: validateReferenceImageUrl(
      getValue('reference_image_url'),
      'URL foto referensi produk',
    ),

    reference_image_name: validateOptionalText(
      getValue('reference_image_name'),
      'Nama foto referensi',
      255,
    ),

    reference_notes: validateOptionalText(
      getValue('reference_notes'),
      'Catatan referensi',
    ),

    production_status: productionStatus,

    production_notes: validateOptionalText(
      getValue('production_notes'),
      'Catatan produksi',
    ),
  };
}

/**
 * Memastikan pesanan tersedia dan belum selesai.
 *
 * Pemeriksaan ini merupakan validasi awal.
 * Repository tetap memeriksa ulang dalam transaksi.
 */
async function ensureOrderCanBeModified(orderId) {
  const order = await findOrderById(orderId);

  if (!order) {
    throw createHttpError(
      'Pesanan tidak ditemukan.',
      404,
    );
  }

  if (order.completed_at) {
    throw createHttpError(
      'Produk tidak dapat diubah karena pesanan sudah selesai.',
      422,
    );
  }

  return order;
}

/**
 * Memastikan pesanan tersedia untuk proses pembacaan.
 *
 * Pesanan yang sudah selesai tetap boleh dilihat.
 */
async function ensureOrderCanBeRead(orderId) {
  const order = await findOrderById(orderId);

  if (!order) {
    throw createHttpError(
      'Pesanan tidak ditemukan.',
      404,
    );
  }

  return order;
}

/**
 * Mengubah error Repository menjadi HTTP error.
 */
function handleOrderItemRepositoryError(error) {
  switch (error.code) {
    case 'ORDER_NOT_FOUND':
      throw createHttpError(
        'Pesanan tidak ditemukan.',
        404,
      );

    case 'ORDER_ALREADY_COMPLETED':
      throw createHttpError(
        'Pesanan sudah selesai dan tidak dapat diubah.',
        422,
      );

    case 'ORDER_PRODUCTION_ALREADY_STARTED':
      throw createHttpError(
        'Produk baru tidak dapat ditambahkan setelah produksi pesanan dimulai.',
        422,
      );

    case 'ORDER_ITEM_SPECIFICATION_LOCKED':
      throw createHttpError(
        error.message,
        422,
      );

    case 'PRODUCTION_STATUS_TRANSITION_INVALID':
      throw createHttpError(
        error.message,
        422,
      );

    case 'ORDER_ITEM_PRODUCTION_STARTED':
      throw createHttpError(
        error.message,
        422,
      );

    case 'ORDER_MINIMUM_ITEM':
      throw createHttpError(
        error.message,
        422,
      );

    case 'ORDER_ITEM_DATA_INVALID':
      throw createHttpError(
        error.message,
        422,
      );

    default:
      if (error.statusCode) {
        throw error;
      }

      throw error;
  }
}

/**
 * Mengambil seluruh produk berdasarkan pesanan.
 */
export async function getOrderItems(orderId) {
  const validOrderId = validateId(
    orderId,
    'ID pesanan',
  );

  await ensureOrderCanBeRead(validOrderId);

  return findOrderItemsByOrderId(validOrderId);
}

/**
 * Mengambil detail satu produk.
 */
export async function getOrderItem(id) {
  const validId = validateId(
    id,
    'ID produk',
  );

  const item = await findOrderItemById(validId);

  if (!item) {
    throw createHttpError(
      'Detail produk tidak ditemukan.',
      404,
    );
  }

  return item;
}

/**
 * Menambahkan produk baru ke pesanan.
 *
 * Whitelist memastikan hanya spesifikasi produk
 * yang dapat dikirim oleh request.
 *
 * Status produk baru selalu ditentukan sebagai NEW.
 */
export async function addOrderItem(orderId, payload) {
  const validOrderId = validateId(
    orderId,
    'ID pesanan',
  );

  validateObject(payload);

  // Menolak properti yang tidak terdaftar.
  assertAllowedFields(
    payload,
    CREATE_ORDER_ITEM_FIELDS,
    'Data produk',
  );

  // Memastikan pesanan belum selesai.
  await ensureOrderCanBeModified(validOrderId);

  // Produk baru otomatis dimulai dari NEW.
  const itemData = validateOrderItemData({
    ...payload,
    production_status: 'NEW',
  });

  try {
    return await createOrderItem(
      validOrderId,
      itemData,
    );
  } catch (error) {
    handleOrderItemRepositoryError(error);
  }
}

/**
 * Memperbarui spesifikasi produk atau status produksi.
 *
 * Whitelist hanya menerima:
 * - Spesifikasi produk.
 * - Status produksi.
 * - Catatan produksi.
 *
 * Field yang tidak dikirim mempertahankan nilai lama.
 * Pemeriksaan akhir dilakukan Repository di dalam transaksi.
 */
export async function updateExistingOrderItem(
  id,
  payload,
) {
  const validId = validateId(
    id,
    'ID produk',
  );

  validateObject(payload);

  if (Object.keys(payload).length === 0) {
    throw createHttpError(
      'Minimal satu properti harus dikirim untuk memperbarui produk.',
      400,
    );
  }

  // Menolak properti yang tidak terdaftar.
  assertAllowedFields(
    payload,
    UPDATE_ORDER_ITEM_FIELDS,
    'Data produk',
  );

  // Membaca data awal untuk memastikan produk tersedia.
  const existingItem = await findOrderItemById(
    validId,
  );

  if (!existingItem) {
    throw createHttpError(
      'Detail produk tidak ditemukan.',
      404,
    );
  }

  // Pemeriksaan awal pesanan.
  // Repository akan memeriksanya kembali setelah lock.
  await ensureOrderCanBeModified(
    String(existingItem.order_id),
  );

  const itemData = validateOrderItemData(
    payload,
    existingItem,
  );

  try {
    const updatedItem = await updateOrderItemById(
      validId,
      itemData,
      Object.keys(payload),
    );

    if (!updatedItem) {
      throw createHttpError(
        'Detail produk tidak ditemukan.',
        404,
      );
    }

    return updatedItem;
  } catch (error) {
    handleOrderItemRepositoryError(error);
  }
}

/**
 * Menghapus produk dari pesanan.
 *
 * Aturan:
 * - Pesanan harus belum selesai.
 * - Produk harus masih berstatus NEW.
 * - Pesanan harus tetap memiliki minimal satu produk.
 *
 * Pemeriksaan akhir dilakukan dalam transaksi Repository.
 */
export async function removeOrderItem(id) {
  const validId = validateId(
    id,
    'ID produk',
  );

  const existingItem = await findOrderItemById(
    validId,
  );

  if (!existingItem) {
    throw createHttpError(
      'Detail produk tidak ditemukan.',
      404,
    );
  }

  await ensureOrderCanBeModified(
    String(existingItem.order_id),
  );

  if (existingItem.production_status !== 'NEW') {
    throw createHttpError(
      'Produk yang sudah memasuki proses produksi tidak dapat dihapus.',
      422,
    );
  }

  try {
    const result = await deleteOrderItemById(
      validId,
    );

    if (!result) {
      throw createHttpError(
        'Detail produk tidak ditemukan.',
        404,
      );
    }

    if (result.reference_image_storage_key) {
      await deleteReferenceImage(
        result.reference_image_storage_key,
      ).catch((error) => {
        console.error(
          '[storage] Gagal membersihkan foto produk yang dihapus:',
          error.message,
        );
      });
    }

    return result;
  } catch (error) {
    handleOrderItemRepositoryError(error);
  }
}


/**
 * Menyimpan foto referensi baru dan mengaitkannya ke satu order item.
 * Berkas baru dihapus kembali jika pembaruan database gagal.
 */
export async function uploadOrderItemReferenceImage(id, file) {
  const validId = validateId(id, 'ID produk');
  const existingItem = await findOrderItemById(validId);

  if (!existingItem) {
    throw createHttpError('Detail produk tidak ditemukan.', 404);
  }

  await ensureOrderCanBeModified(String(existingItem.order_id));

  const savedFile = await saveReferenceImage(file);
  const imageUrl = `/api/v1/order-items/${validId}/reference-image`;

  try {
    const result = await replaceOrderItemReferenceImageById(
      validId,
      {
        reference_image_url: imageUrl,
        reference_image_name: savedFile.originalName,
        reference_image_storage_key: savedFile.storageKey,
      },
    );

    if (!result?.item) {
      throw createHttpError('Detail produk tidak ditemukan.', 404);
    }

    if (result.previousStorageKey) {
      await deleteReferenceImage(result.previousStorageKey).catch((error) => {
        console.error(
          '[storage] Gagal membersihkan foto referensi sebelumnya:',
          error.message,
        );
      });
    }

    return result.item;
  } catch (error) {
    await deleteReferenceImage(savedFile.storageKey).catch((cleanupError) => {
      console.error(
        '[storage] Gagal membersihkan upload foto yang dibatalkan:',
        cleanupError.message,
      );
    });

    handleOrderItemRepositoryError(error);
  }
}

/** Mengambil konten foto setelah sesi Admin diverifikasi middleware. */
export async function getOrderItemReferenceImage(id) {
  const validId = validateId(id, 'ID produk');
  const image = await findOrderItemReferenceImageById(validId);

  if (!image) {
    throw createHttpError('Detail produk tidak ditemukan.', 404);
  }

  if (!image.reference_image_storage_key) {
    throw createHttpError('Foto referensi belum tersedia.', 404);
  }

  let content;

  try {
    content = await readReferenceImage(
      image.reference_image_storage_key,
    );
  } catch (error) {
    if (error.code === 'ENOENT') {
      throw createHttpError(
        'File foto referensi tidak ditemukan di penyimpanan.',
        404,
      );
    }

    throw error;
  }

  return {
    content,
    contentType: getReferenceImageContentType(
      image.reference_image_storage_key,
    ),
    fileName: image.reference_image_name,
  };
}

/** Menghapus foto referensi tanpa menghapus produk pesanan. */
export async function deleteOrderItemReferenceImage(id) {
  const validId = validateId(id, 'ID produk');
  const image = await findOrderItemReferenceImageById(validId);

  if (!image) {
    throw createHttpError('Detail produk tidak ditemukan.', 404);
  }

  const existingItem = await findOrderItemById(validId);

  if (!existingItem) {
    throw createHttpError('Detail produk tidak ditemukan.', 404);
  }

  await ensureOrderCanBeModified(String(existingItem.order_id));

  try {
    const result = await clearOrderItemReferenceImageById(validId);

    if (!result) {
      throw createHttpError('Detail produk tidak ditemukan.', 404);
    }

    if (result.previousStorageKey) {
      await deleteReferenceImage(result.previousStorageKey).catch((error) => {
        console.error(
          '[storage] Gagal menghapus file foto referensi:',
          error.message,
        );
      });
    }

    return { id: validId };
  } catch (error) {
    handleOrderItemRepositoryError(error);
  }
}
