import { findPublicOrders } from '../repositories/public.repository.js';

/**
 * Tahap pesanan yang ditampilkan ke pelanggan.
 * Urutan array menentukan urutan tahap pada tampilan progres.
 */
export const PUBLIC_STAGES = Object.freeze({
  WAITING: 'WAITING',
  PRODUCTION: 'PRODUCTION',
  READY: 'READY',
  IN_TRANSIT: 'IN_TRANSIT',
  DELIVERED: 'DELIVERED',
  COMPLETED: 'COMPLETED',
});

const STAGE_LABELS = Object.freeze({
  [PUBLIC_STAGES.WAITING]: 'Menunggu Dikerjakan',
  [PUBLIC_STAGES.PRODUCTION]: 'Sedang Dikerjakan',
  [PUBLIC_STAGES.READY]: 'Siap Dikirim',
  [PUBLIC_STAGES.IN_TRANSIT]: 'Dalam Pengiriman',
  [PUBLIC_STAGES.DELIVERED]: 'Sudah Sampai',
  [PUBLIC_STAGES.COMPLETED]: 'Selesai',
});

/**
 * Menyamarkan nama pelanggan agar identitas tidak terbuka untuk umum.
 * Contoh: "Budi Santoso" -> "B*** S******".
 */
export function maskCustomerName(name) {
  if (typeof name !== 'string' || !name.trim()) {
    return '***';
  }

  return name
    .trim()
    .split(/\s+/)
    .map((word) => `${word[0]}${'*'.repeat(Math.min(word.length - 1, 6))}`)
    .join(' ');
}

/**
 * Menentukan tahap pesanan dari status produksi dan pengiriman.
 */
export function resolveStage({ completedAt, deliveryStatus, items }) {
  if (completedAt) return PUBLIC_STAGES.COMPLETED;
  if (deliveryStatus === 'DELIVERED') return PUBLIC_STAGES.DELIVERED;
  if (deliveryStatus === 'IN_TRANSIT') return PUBLIC_STAGES.IN_TRANSIT;

  const statuses = items.map((item) => item.production_status);

  if (statuses.length > 0 && statuses.every((status) => status === 'READY_TO_SHIP')) {
    return PUBLIC_STAGES.READY;
  }

  if (statuses.length === 0 || statuses.every((status) => status === 'NEW')) {
    return PUBLIC_STAGES.WAITING;
  }

  return PUBLIC_STAGES.PRODUCTION;
}

/**
 * Mengubah satu baris database menjadi data pesanan publik.
 */
function toPublicOrder(row) {
  const items = row.items.map((item) => ({
    product_name: item.product_name,
    quantity: Number(item.quantity),
    production_status: item.production_status,
  }));

  const stage = resolveStage({
    completedAt: row.completed_at,
    deliveryStatus: row.delivery_status,
    items,
  });

  return {
    order_code: row.order_code,
    customer_label: maskCustomerName(row.customer_name),
    order_date: row.order_date,
    target_delivery_date: row.target_delivery_date,
    scheduled_date: row.scheduled_date,
    stage,
    stage_label: STAGE_LABELS[stage],
    items,
  };
}

/**
 * Menghitung jumlah pesanan per tahap.
 */
function countByStage(orders) {
  const counts = Object.fromEntries(
    Object.values(PUBLIC_STAGES).map((stage) => [stage, 0]),
  );

  for (const order of orders) {
    counts[order.stage] += 1;
  }

  return counts;
}

/**
 * Menyusun ringkasan progres pesanan untuk halaman publik.
 */
export async function getPublicOverview() {
  const rows = await findPublicOrders();
  const orders = rows.map(toPublicOrder);

  return {
    generated_at: new Date().toISOString(),
    stage_counts: countByStage(orders),
    orders,
  };
}
