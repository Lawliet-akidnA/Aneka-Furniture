import { pool } from '../config/database.js';

/**
 * Memastikan koneksi database tersedia.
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
 * Mengambil seluruh data pelanggan.
 */
export async function findAllCustomers() {
  const db = getDatabasePool();

  const query = `
    SELECT
      id,
      customer_name,
      phone,
      address,
      created_at,
      updated_at
    FROM customers
    ORDER BY created_at DESC, id DESC;
  `;

  const result = await db.query(query);

  return result.rows;
}

/**
 * Mengambil satu pelanggan berdasarkan ID.
 */
export async function findCustomerById(id) {
  const db = getDatabasePool();

  const query = `
    SELECT
      id,
      customer_name,
      phone,
      address,
      created_at,
      updated_at
    FROM customers
    WHERE id = $1;
  `;

  const result = await db.query(query, [id]);

  return result.rows[0] ?? null;
}

/**
 * Menambahkan pelanggan baru.
 */
export async function createCustomer(customerData) {
  const db = getDatabasePool();

  const { customer_name, phone, address } = customerData;

  const query = `
    INSERT INTO customers (
      customer_name,
      phone,
      address
    )
    VALUES ($1, $2, $3)
    RETURNING
      id,
      customer_name,
      phone,
      address,
      created_at,
      updated_at;
  `;

  const values = [
    customer_name,
    phone,
    address ?? null,
  ];

  const result = await db.query(query, values);

  return result.rows[0];
}

/**
 * Memperbarui data pelanggan.
 */
export async function updateCustomerById(id, customerData) {
  const db = getDatabasePool();

  const { customer_name, phone, address } = customerData;

  const query = `
    UPDATE customers
    SET
      customer_name = $1,
      phone = $2,
      address = $3,
      updated_at = NOW()
    WHERE id = $4
    RETURNING
      id,
      customer_name,
      phone,
      address,
      created_at,
      updated_at;
  `;

  const values = [
    customer_name,
    phone,
    address ?? null,
    id,
  ];

  const result = await db.query(query, values);

  return result.rows[0] ?? null;
}