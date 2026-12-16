import { cn } from '@/lib/utils.js';

const tones = {
  neutral: 'bg-surface-muted text-muted border-border',
  warning: 'bg-warning-bg text-warning-text border-transparent',
  success: 'bg-success-bg text-success-text border-transparent',
  info: 'bg-info-bg text-info-text border-transparent',
  danger: 'bg-danger-bg text-danger-text border-transparent',
};

const statuses = {
  NEW: ['neutral', 'Pesanan Baru'],
  IN_PRODUCTION: ['warning', 'Sedang Diproduksi'],
  IN_PROGRESS: ['warning', 'Dalam Proses Produksi'],
  READY_TO_SHIP: ['success', 'Siap Kirim'],
  IN_TRANSIT: ['info', 'Dalam Pengiriman'],
  DELIVERED: ['success', 'Terkirim'],
  COMPLETED: ['success', 'Selesai'],
};

export function Badge({ tone = 'neutral', children }) {
  return <span className={cn('inline-flex whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold', tones[tone])}>{children}</span>;
}

export function StatusBadge({ status, label }) {
  const [tone, text] = statuses[status] ?? ['neutral', 'Belum Ada Produk'];
  return <Badge tone={tone}>{label ?? text}</Badge>;
}

export function OrderStatusBadge({ order }) {
  return <StatusBadge status={order.completed_at ? 'COMPLETED' : order.overall_production_status} />;
}
