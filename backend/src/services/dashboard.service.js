
import {
  findDashboardSummary,
} from '../repositories/dashboard.repository.js';

const STATISTICS_FIELDS = [
  'total_orders',
  'new_orders',
  'in_progress_orders',
  'ready_to_ship_orders',
  'in_transit_deliveries',
  'completed_orders',
  'delivered_pending_confirmation',
  'orders_without_items',
  'overdue_deliveries',
];

const PRODUCTION_FIELDS = [
  'total_items',
  'total_units',
  'new_items',
  'new_units',
  'in_production_items',
  'in_production_units',
  'ready_to_ship_items',
  'ready_to_ship_units',
];

const ARRAY_FIELDS = [
  'recent_orders',
  'production_orders',
  'production_items',
  'upcoming_deliveries',
  'overdue_deliveries',
  'pending_completion_orders',
];

const ID_FIELDS = new Set([
  'id',
  'item_id',
  'order_id',
  'customer_id',
  'delivery_id',
]);

const NUMERIC_FIELDS = new Set([
  ...STATISTICS_FIELDS,
  ...PRODUCTION_FIELDS,

  'item_count',
  'total_quantity',

  'new_item_count',
  'new_item_quantity',

  'in_production_item_count',
  'in_production_item_quantity',

  'ready_to_ship_item_count',
  'ready_to_ship_item_quantity',

  'quantity',
  'days_until_scheduled',
  'overdue_days',
]);

const DATE_FIELDS = new Set([
  'order_date',
  'target_delivery_date',
  'scheduled_date',
]);

const TIMESTAMP_FIELDS = new Set([
  'generated_at',
  'created_at',
  'updated_at',
  'completed_at',
  'delivered_at',
  'last_production_update',
  'production_started_at',
  'production_completed_at',
]);

/**
 * Membuat error internal Dashboard.
 */
function createDashboardError(message) {
  const error = new Error(message);

  error.statusCode = 500;
  error.code = 'DASHBOARD_RESPONSE_INVALID';

  return error;
}

/**
 * Memastikan nilai merupakan objek.
 */
function assertObject(value, fieldName) {
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value)
  ) {
    throw createDashboardError(
      `Struktur ${fieldName} Dashboard tidak valid.`,
    );
  }
}

/**
 * Memastikan properti wajib tersedia.
 */
function assertRequiredFields(value, fields, fieldName) {
  for (const field of fields) {
    if (!Object.hasOwn(value, field)) {
      throw createDashboardError(
        `Properti ${fieldName}.${field} tidak tersedia.`,
      );
    }
  }
}

/**
 * Memastikan angka merupakan integer yang aman.
 */
function normalizeInteger(value, fieldName) {
  let normalizedValue = value;

  if (
    typeof normalizedValue === 'string' &&
    /^\d+$/.test(normalizedValue)
  ) {
    normalizedValue = Number(normalizedValue);
  }

  if (
    typeof normalizedValue !== 'number' ||
    !Number.isSafeInteger(normalizedValue) ||
    normalizedValue < 0
  ) {
    throw createDashboardError(
      `Nilai ${fieldName} harus berupa integer nonnegatif yang aman.`,
    );
  }

  return normalizedValue;
}

/**
 * Menormalisasi tanggal bisnis menjadi YYYY-MM-DD.
 *
 * Tidak menggunakan konversi timezone untuk
 * tanggal DATE PostgreSQL.
 */
function normalizeDate(value, fieldName) {
  if (value === null || value === undefined) {
    return null;
  }

  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) {
      throw createDashboardError(
        `Format tanggal ${fieldName} tidak valid.`,
      );
    }

    return value.toISOString().slice(0, 10);
  }

  if (
    typeof value !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    throw createDashboardError(
      `Format tanggal ${fieldName} harus YYYY-MM-DD.`,
    );
  }

  const parsedDate = new Date(
    `${value}T00:00:00.000Z`,
  );

  if (
    Number.isNaN(parsedDate.getTime()) ||
    parsedDate.toISOString().slice(0, 10) !== value
  ) {
    throw createDashboardError(
      `Tanggal ${fieldName} tidak valid.`,
    );
  }

  return value;
}

/**
 * Menormalisasi timestamp menjadi ISO 8601 UTC.
 */
function normalizeTimestamp(value, fieldName) {
  if (value === null || value === undefined) {
    return null;
  }

  const timestamp = value instanceof Date
    ? value
    : new Date(value);

  if (Number.isNaN(timestamp.getTime())) {
    throw createDashboardError(
      `Format timestamp ${fieldName} tidak valid.`,
    );
  }

  return timestamp.toISOString();
}

/**
 * Menormalisasi nilai response berdasarkan nama properti.
 *
 * Proses dilakukan secara rekursif untuk seluruh objek
 * dan array dalam response Dashboard.
 */
function normalizeDashboardValue(value, fieldName = '') {
  if (value === null || value === undefined) {
    return null;
  }

  if (ID_FIELDS.has(fieldName)) {
    return String(value);
  }

  // overdue_deliveries adalah angka di statistics dan array di summary.
  if (NUMERIC_FIELDS.has(fieldName) && !Array.isArray(value)) {
    return normalizeInteger(value, fieldName);
  }

  if (DATE_FIELDS.has(fieldName)) {
    return normalizeDate(value, fieldName);
  }

  if (TIMESTAMP_FIELDS.has(fieldName)) {
    return normalizeTimestamp(value, fieldName);
  }

  if (Array.isArray(value)) {
    return value.map((item) =>
      normalizeDashboardValue(item),
    );
  }

  if (value instanceof Date) {
    return normalizeTimestamp(value, fieldName);
  }

  if (
    typeof value === 'object' &&
    value !== null
  ) {
    const normalizedObject = {};

    for (const [key, nestedValue] of Object.entries(value)) {
      normalizedObject[key] = normalizeDashboardValue(
        nestedValue,
        key,
      );
    }

    return normalizedObject;
  }

  return value;
}

/**
 * Memvalidasi dan menormalisasi seluruh response Dashboard.
 */
function normalizeDashboardSummary(summary) {
  assertObject(summary, 'summary');

  assertObject(summary.statistics, 'statistics');

  assertObject(
    summary.production_summary,
    'production_summary',
  );

  assertRequiredFields(
    summary.statistics,
    STATISTICS_FIELDS,
    'statistics',
  );

  assertRequiredFields(
    summary.production_summary,
    PRODUCTION_FIELDS,
    'production_summary',
  );

  for (const field of ARRAY_FIELDS) {
    if (!Array.isArray(summary[field])) {
      throw createDashboardError(
        `Properti ${field} harus berupa array.`,
      );
    }
  }

  if (!summary.generated_at) {
    throw createDashboardError(
      'Waktu pembuatan Dashboard tidak tersedia.',
    );
  }

  const normalizedSummary = normalizeDashboardValue(summary);

  return {
    generated_at: normalizedSummary.generated_at,

    statistics: normalizedSummary.statistics,

    production_summary: normalizedSummary.production_summary,

    recent_orders: normalizedSummary.recent_orders,

    production_orders: normalizedSummary.production_orders,

    production_items: normalizedSummary.production_items,

    upcoming_deliveries: normalizedSummary.upcoming_deliveries,

    overdue_deliveries: normalizedSummary.overdue_deliveries,

    pending_completion_orders:
      normalizedSummary.pending_completion_orders,
  };
}

/**
 * Mengambil seluruh ringkasan Dashboard.
 */
export async function getDashboardSummary() {
  const summary = await findDashboardSummary();

  return normalizeDashboardSummary(summary);
}
