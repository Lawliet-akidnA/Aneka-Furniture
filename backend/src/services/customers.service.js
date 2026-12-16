import {
  findAllCustomers,
  findCustomerById as findCustomerRecord,
  createCustomer as insertCustomer,
  updateCustomerById as updateCustomerRecord,
} from '../repositories/customers.repository.js';

import { assertAllowedFields } from '../utils/request.validator.js';

const CUSTOMER_ALLOWED_FIELDS = [
  'customer_name',
  'phone',
  'address',
];

/**
 * Membuat HTTP error yang dapat diproses
 * oleh middleware Error Handler.
 */
function createHttpError(message, statusCode) {
  const error = new Error(message);
  error.statusCode = statusCode;

  return error;
}

/**
 * Memvalidasi dan menormalisasi ID pelanggan.
 * ID PostgreSQL BIGINT dipertahankan sebagai string
 * agar tidak kehilangan presisi angka JavaScript.
 */
function validateCustomerId(id) {
  if (typeof id !== 'string' || !/^[1-9]\d*$/.test(id)) {
    throw createHttpError(
      'ID pelanggan harus berupa bilangan bulat positif.',
      400,
    );
  }

  try {
    const numericId = BigInt(id);
    const maxBigInt = 9223372036854775807n;

    if (numericId > maxBigInt) {
      throw createHttpError(
        'ID pelanggan melebihi batas yang diperbolehkan.',
        400,
      );
    }
  } catch (error) {
    if (error.statusCode) {
      throw error;
    }

    throw createHttpError(
      'ID pelanggan tidak valid.',
      400,
    );
  }

  return id;
}

/**
 * Memvalidasi data pelanggan.
 *
 * customer_name: wajib, maksimal 150 karakter.
 * phone: wajib, maksimal 30 karakter.
 * address: opsional.
 */
function validateCustomerData(payload) {
  if (
    !payload ||
    typeof payload !== 'object' ||
    Array.isArray(payload)
  ) {
    throw createHttpError(
      'Data pelanggan harus berupa objek.',
      400,
    );
  }

  const customerName =
    typeof payload.customer_name === 'string'
      ? payload.customer_name.trim()
      : '';

  const phone =
    typeof payload.phone === 'string'
      ? payload.phone.trim()
      : '';

  if (!customerName) {
    throw createHttpError(
      'Nama pelanggan wajib diisi.',
      400,
    );
  }

  if (customerName.length > 150) {
    throw createHttpError(
      'Nama pelanggan maksimal 150 karakter.',
      400,
    );
  }

  if (!phone) {
    throw createHttpError(
      'Nomor telepon pelanggan wajib diisi.',
      400,
    );
  }

  if (phone.length > 30) {
    throw createHttpError(
      'Nomor telepon maksimal 30 karakter.',
      400,
    );
  }

  let address = null;

  if (payload.address !== undefined && payload.address !== null) {
    if (typeof payload.address !== 'string') {
      throw createHttpError(
        'Alamat pelanggan harus berupa teks.',
        400,
      );
    }

    address = payload.address.trim() || null;
  }

  return {
    customer_name: customerName,
    phone,
    address,
  };
}

/**
 * Mengambil seluruh data pelanggan.
 */
export async function getAllCustomers() {
  return findAllCustomers();
}

/**
 * Mengambil detail pelanggan.
 */
export async function getCustomerById(id) {
  const validId = validateCustomerId(id);

  const customer = await findCustomerRecord(validId);

  if (!customer) {
    throw createHttpError(
      'Pelanggan tidak ditemukan.',
      404,
    );
  }

  return customer;
}

/**
 * Menambahkan pelanggan baru.
 */
export async function createNewCustomer(payload) {
  assertAllowedFields(
    payload,
    CUSTOMER_ALLOWED_FIELDS,
    'Data pelanggan',
  );

  const customerData = validateCustomerData(payload);

  return insertCustomer(customerData);
}

/**
 * Memperbarui data pelanggan.
 */
export async function updateExistingCustomer(id, payload) {
  const validId = validateCustomerId(id);

  assertAllowedFields(
    payload,
    CUSTOMER_ALLOWED_FIELDS,
    'Data pelanggan',
  );

  const customerData = validateCustomerData(payload);

  const customer = await updateCustomerRecord(
    validId,
    customerData,
  );

  if (!customer) {
    throw createHttpError(
      'Pelanggan tidak ditemukan.',
      404,
    );
  }

  return customer;
}