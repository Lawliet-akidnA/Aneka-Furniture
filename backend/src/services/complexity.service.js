import { env } from '../config/env.js';
import { findOrderById } from '../repositories/orders.repository.js';
import {
  findOrderItemById,
  saveOrderItemComplexity,
} from '../repositories/order-items.repository.js';
import { assertAllowedFields } from '../utils/request.validator.js';
import {
  createAiHttpError,
  postJsonToAiService,
} from './ai-service.client.js';
import {
  COMPLEXITY_CLASSES,
  CUSTOMER_SEGMENTS,
  FINISHING_LEVELS,
  INPUT_LIMITS,
  MATERIAL_TYPES,
  PREDICTION_DISCLAIMER,
  PREDICTION_SOURCE,
  PRODUCT_CATALOG,
  TRAINING_RANGES,
} from './complexity.constants.js';

const REQUEST_FIELDS = ['ml_inputs'];

const ML_INPUT_FIELDS = [
  'customer_segment',
  'product_category',
  'product_type',
  'material_type',
  'finishing_level',
  'panel_count',
  'design_revision',
  'assembly_service_requested',
];

const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Membuat HTTP error untuk middleware Error Handler.
 */
function createHttpError(message, statusCode) {
  const error = new Error(message);

  error.statusCode = statusCode;

  return error;
}

/**
 * Opsi pilihan untuk form estimasi (sumber tunggal bagi frontend).
 */
export function getComplexityOptions() {
  return {
    customer_segments: [...CUSTOMER_SEGMENTS],
    product_categories: Object.entries(PRODUCT_CATALOG).map(
      ([category, productTypes]) => ({
        category,
        product_types: [...productTypes],
      }),
    ),
    material_types: [...MATERIAL_TYPES],
    finishing_levels: [...FINISHING_LEVELS],
    limits: {
      panel_count: { ...INPUT_LIMITS.panel_count },
      design_revision: { ...INPUT_LIMITS.design_revision },
    },
    training_ranges: Object.fromEntries(
      Object.entries(TRAINING_RANGES).map(([field, range]) => [
        field,
        { min: range.min, max: range.max },
      ]),
    ),
    disclaimer: PREDICTION_DISCLAIMER,
  };
}

/**
 * Memvalidasi nilai pilihan terhadap daftar yang dikenali model.
 */
function validateChoice(value, allowedValues, label) {
  if (typeof value !== 'string' || !allowedValues.includes(value)) {
    throw createHttpError(
      `${label} tidak valid. Pilih salah satu dari daftar yang tersedia.`,
      400,
    );
  }

  return value;
}

/**
 * Memvalidasi bilangan bulat dalam rentang.
 */
function validateInteger(value, { min, max }, label) {
  if (!Number.isInteger(value) || value < min || value > max) {
    throw createHttpError(
      `${label} harus berupa bilangan bulat antara ${min} dan ${max}.`,
      400,
    );
  }

  return value;
}

/**
 * Memvalidasi isian tambahan untuk model. Semua isian wajib diisi.
 */
export function validateMlInputs(inputs) {
  if (!inputs || typeof inputs !== 'object' || Array.isArray(inputs)) {
    throw createHttpError('Isian estimasi harus berupa objek.', 400);
  }

  assertAllowedFields(inputs, ML_INPUT_FIELDS, 'Isian estimasi');

  const productCategory = validateChoice(
    inputs.product_category,
    Object.keys(PRODUCT_CATALOG),
    'Kategori produk',
  );

  if (typeof inputs.assembly_service_requested !== 'boolean') {
    throw createHttpError('Layanan perakitan harus berupa ya atau tidak.', 400);
  }

  return {
    customer_segment: validateChoice(
      inputs.customer_segment,
      CUSTOMER_SEGMENTS,
      'Segmen pelanggan',
    ),
    product_category: productCategory,
    product_type: validateChoice(
      inputs.product_type,
      PRODUCT_CATALOG[productCategory],
      'Tipe produk',
    ),
    material_type: validateChoice(inputs.material_type, MATERIAL_TYPES, 'Bahan kayu'),
    finishing_level: validateChoice(inputs.finishing_level, FINISHING_LEVELS, 'Finishing'),
    panel_count: validateInteger(inputs.panel_count, INPUT_LIMITS.panel_count, 'Jumlah panel'),
    design_revision: validateInteger(
      inputs.design_revision,
      INPUT_LIMITS.design_revision,
      'Revisi desain',
    ),
    assembly_service_requested: inputs.assembly_service_requested,
  };
}

/**
 * Menghitung selisih hari antara dua tanggal YYYY-MM-DD.
 */
export function calculateDeadlineDays(orderDate, targetDate) {
  const toUtcTime = (value) => {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value));

    if (!match) {
      return null;
    }

    return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  };

  const start = toUtcTime(orderDate);
  const end = toUtcTime(targetDate);

  if (start === null || end === null) {
    throw createHttpError('Tanggal pesanan atau target pengiriman tidak valid.', 422);
  }

  const days = Math.round((end - start) / MILLISECONDS_PER_DAY);

  if (days < 0) {
    throw createHttpError('Target pengiriman tidak boleh sebelum tanggal pesanan.', 422);
  }

  return days;
}

/**
 * Mengubah ukuran produk (string NUMERIC) menjadi angka positif.
 */
function toPositiveNumber(value) {
  const number = Number(value);

  return Number.isFinite(number) && number > 0 ? number : null;
}

/**
 * Menyusun isi permintaan untuk model dari data barang, pesanan, dan isian.
 *
 * Seluruh barang saat ini dicatat sebagai pesanan custom (is_custom = true).
 */
export function buildModelPayload(item, order, mlInputs) {
  const length = toPositiveNumber(item.length_cm);
  const width = toPositiveNumber(item.width_cm);
  const height = toPositiveNumber(item.height_cm);

  if (length === null || width === null || height === null) {
    throw createHttpError(
      'Lengkapi dulu ukuran barang (panjang, lebar, tinggi) sebelum menghitung estimasi.',
      422,
    );
  }

  return {
    customer_segment: mlInputs.customer_segment,
    product_category: mlInputs.product_category,
    product_type: mlInputs.product_type,
    material_type: mlInputs.material_type,
    is_custom: true,
    finishing_level: mlInputs.finishing_level,
    length_cm: length,
    width_cm: width,
    height_cm: height,
    panel_count: mlInputs.panel_count,
    quantity: Number(item.quantity),
    design_revision: mlInputs.design_revision,
    assembly_service_requested: mlInputs.assembly_service_requested,
    delivery_deadline_days: calculateDeadlineDays(
      order.order_date,
      order.target_delivery_date,
    ),
  };
}

/**
 * Peringatan untuk nilai yang berada di luar rentang data latih model.
 */
export function buildRangeWarnings(modelPayload) {
  const warnings = [];

  for (const [field, range] of Object.entries(TRAINING_RANGES)) {
    const value = modelPayload[field];

    if (value < range.min || value > range.max) {
      warnings.push(
        `${range.label} = ${value} di luar rentang data latih (${range.min}–${range.max}). Hasil kurang dapat diandalkan.`,
      );
    }
  }

  return warnings;
}

/**
 * Memvalidasi jawaban layanan estimasi kompleksitas.
 */
export function validatePredictionResponse(result) {
  const { complexity_class: complexityClass, probabilities } = result;

  if (!COMPLEXITY_CLASSES.includes(complexityClass)) {
    throw createAiHttpError(
      'Hasil estimasi tidak sesuai format yang diharapkan.',
      502,
      'AI_INVALID_JSON',
    );
  }

  const normalizedProbabilities = {};

  for (const className of COMPLEXITY_CLASSES) {
    const value = probabilities?.[className];

    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 1) {
      throw createAiHttpError(
        'Peluang hasil estimasi tidak sesuai format yang diharapkan.',
        502,
        'AI_INVALID_JSON',
      );
    }

    normalizedProbabilities[className] = value;
  }

  return { complexity_class: complexityClass, probabilities: normalizedProbabilities };
}

/**
 * Memanggil layanan estimasi kompleksitas tim AI.
 */
async function requestComplexityPrediction(modelPayload) {
  if (!env.ai.complexityServiceUrl) {
    throw createAiHttpError(
      'Fitur estimasi kompleksitas belum dikonfigurasi. Isi AI_COMPLEXITY_URL di backend/.env.',
      503,
      'AI_NOT_CONFIGURED',
    );
  }

  const result = await postJsonToAiService({
    url: env.ai.complexityServiceUrl,
    body: modelPayload,
    logLabel: 'complexity-ai',
    timeoutMs: env.ai.teamServiceTimeoutMs,
  });

  return validatePredictionResponse(result);
}

/**
 * Memvalidasi ID BIGINT PostgreSQL.
 */
function validateId(value) {
  const id = typeof value === 'string' ? value : null;

  if (!id || !/^[1-9]\d*$/.test(id) || BigInt(id) > 9223372036854775807n) {
    throw createHttpError('ID produk harus berupa bilangan bulat positif.', 400);
  }

  return id;
}

/**
 * Menghitung dan menyimpan estimasi kompleksitas untuk satu barang.
 *
 * Tidak ada yang disimpan jika layanan estimasi gagal.
 */
export async function estimateItemComplexity(itemId, payload) {
  const validId = validateId(itemId);

  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw createHttpError('Data estimasi harus berupa objek.', 400);
  }

  assertAllowedFields(payload, REQUEST_FIELDS, 'Data estimasi');

  const mlInputs = validateMlInputs(payload.ml_inputs);

  const item = await findOrderItemById(validId);

  if (!item) {
    throw createHttpError('Detail produk tidak ditemukan.', 404);
  }

  const order = await findOrderById(String(item.order_id));

  if (!order) {
    throw createHttpError('Pesanan tidak ditemukan.', 404);
  }

  if (order.completed_at) {
    throw createHttpError(
      'Estimasi tidak dapat diubah karena pesanan sudah selesai.',
      422,
    );
  }

  const modelPayload = buildModelPayload(item, order, mlInputs);
  const prediction = await requestComplexityPrediction(modelPayload);

  const mlPrediction = {
    ...prediction,
    source: PREDICTION_SOURCE,
    predicted_at: new Date().toISOString(),
    warnings: buildRangeWarnings(modelPayload),
  };

  const saved = await saveOrderItemComplexity(validId, mlInputs, mlPrediction);

  if (!saved) {
    throw createHttpError('Detail produk tidak ditemukan.', 404);
  }

  return {
    item_id: String(saved.id),
    ml_inputs: saved.ml_inputs,
    ml_prediction: saved.ml_prediction,
  };
}
