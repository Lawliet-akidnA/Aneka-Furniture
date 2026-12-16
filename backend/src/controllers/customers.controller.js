import {
  getAllCustomers,
  getCustomerById,
  createNewCustomer,
  updateExistingCustomer,
} from '../services/customers.service.js';

/**
 * GET /api/v1/customers
 * Mengambil seluruh data pelanggan.
 */
export async function getAllCustomersController(req, res, next) {
  try {
    const customers = await getAllCustomers();

    return res.status(200).json({
      success: true,
      message: 'Data pelanggan berhasil diambil.',
      data: customers,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/v1/customers/:id
 * Mengambil detail pelanggan berdasarkan ID.
 */
export async function getCustomerByIdController(req, res, next) {
  try {
    const customer = await getCustomerById(req.params.id);

    return res.status(200).json({
      success: true,
      message: 'Detail pelanggan berhasil diambil.',
      data: customer,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/v1/customers
 * Menambahkan pelanggan baru.
 */
export async function createCustomerController(req, res, next) {
  try {
    const customer = await createNewCustomer(req.body);

    return res.status(201).json({
      success: true,
      message: 'Pelanggan berhasil ditambahkan.',
      data: customer,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * PUT /api/v1/customers/:id
 * Memperbarui data pelanggan.
 */
export async function updateCustomerController(req, res, next) {
  try {
    const customer = await updateExistingCustomer(
      req.params.id,
      req.body,
    );

    return res.status(200).json({
      success: true,
      message: 'Data pelanggan berhasil diperbarui.',
      data: customer,
    });
  } catch (error) {
    return next(error);
  }
}