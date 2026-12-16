import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { usePublicOverview } from '@/services/public-queries.js';
import { Badge } from '@/components/ui/badge.jsx';
import { Card } from '@/components/ui/card.jsx';
import { Input } from '@/components/ui/field.jsx';
import { EmptyState, QueryState } from '@/components/feedback/states.jsx';
import { formatDate } from '@/lib/format.js';
import { cn } from '@/lib/utils.js';
import { usePageTitle } from '@/lib/use-page-title.js';
import { useNoIndex } from '@/lib/use-no-index.js';

/** Tahap yang digambarkan pada garis progres, berurutan. */
const PROGRESS_STEPS = [
  { stage: 'WAITING', label: 'Diterima' },
  { stage: 'PRODUCTION', label: 'Dikerjakan' },
  { stage: 'READY', label: 'Siap Kirim' },
  { stage: 'IN_TRANSIT', label: 'Dikirim' },
  { stage: 'DELIVERED', label: 'Sampai' },
];

const STAGE_TONES = {
  WAITING: 'neutral',
  PRODUCTION: 'warning',
  READY: 'success',
  IN_TRANSIT: 'info',
  DELIVERED: 'success',
  COMPLETED: 'success',
};

const ITEM_STATUS_LABELS = {
  NEW: 'Menunggu dikerjakan',
  IN_PRODUCTION: 'Sedang dikerjakan',
  READY_TO_SHIP: 'Siap dikirim',
};

const ITEM_STATUS_TONES = {
  NEW: 'neutral',
  IN_PRODUCTION: 'warning',
  READY_TO_SHIP: 'success',
};

function stepIndexOf(stage) {
  if (stage === 'COMPLETED') return PROGRESS_STEPS.length - 1;
  return PROGRESS_STEPS.findIndex((step) => step.stage === stage);
}

function ProgressSteps({ stage }) {
  const currentIndex = stepIndexOf(stage);

  return (
    <ol className="grid grid-cols-5 gap-1" aria-label="Tahap pesanan">
      {PROGRESS_STEPS.map((step, index) => {
        const isDone = index <= currentIndex;
        const isCurrent = index === currentIndex;

        return (
          <li key={step.stage} className="text-center" aria-current={isCurrent ? 'step' : undefined}>
            <div className={cn('h-2 rounded-full', isDone ? 'bg-primary' : 'bg-border')} />
            <p className={cn('mt-1.5 text-xs leading-4', isCurrent ? 'font-bold text-primary' : 'text-muted')}>{step.label}</p>
          </li>
        );
      })}
    </ol>
  );
}

function OrderProgressCard({ order }) {
  const deliveryDate = order.scheduled_date ?? order.target_delivery_date;
  const deliveryLabel = order.scheduled_date ? 'Jadwal kirim' : 'Perkiraan selesai';

  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="break-all font-display text-lg font-bold">{order.order_code}</p>
          <p className="text-sm text-muted">Atas nama {order.customer_label}</p>
        </div>
        <Badge tone={STAGE_TONES[order.stage]}>{order.stage_label}</Badge>
      </div>

      <div className="mt-4"><ProgressSteps stage={order.stage} /></div>

      <p className="mt-4 text-sm text-muted">
        {deliveryLabel}: <strong className="text-foreground">{formatDate(deliveryDate)}</strong>
      </p>

      <ul className="mt-3 divide-y divide-border border-t border-border">
        {order.items.length === 0 && <li className="py-3 text-sm text-muted">Barang belum dicatat.</li>}
        {order.items.map((item, index) => (
          <li key={`${item.product_name}-${index}`} className="flex flex-wrap items-center justify-between gap-2 py-3">
            <p className="font-semibold">{item.product_name} <span className="font-normal text-muted">× {item.quantity}</span></p>
            <Badge tone={ITEM_STATUS_TONES[item.production_status]}>{ITEM_STATUS_LABELS[item.production_status]}</Badge>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function matchesSearch(order, keyword) {
  const needle = keyword.trim().toLowerCase();
  if (!needle) return true;

  return (
    order.order_code.toLowerCase().includes(needle) ||
    order.items.some((item) => item.product_name.toLowerCase().includes(needle))
  );
}

function StageSummary({ counts }) {
  const active = (counts.WAITING ?? 0) + (counts.PRODUCTION ?? 0) + (counts.READY ?? 0);

  const cards = [
    ['Sedang diproses', active],
    ['Dalam pengiriman', counts.IN_TRANSIT ?? 0],
    ['Sudah sampai', (counts.DELIVERED ?? 0) + (counts.COMPLETED ?? 0)],
  ];

  return (
    <ul className="grid grid-cols-3 gap-3">
      {cards.map(([label, value]) => (
        <li key={label}>
          <Card className="p-4 text-center">
            <p className="font-display text-2xl font-extrabold text-primary">{value}</p>
            <p className="mt-1 text-xs text-muted sm:text-sm">{label}</p>
          </Card>
        </li>
      ))}
    </ul>
  );
}

export default function ProgressPage() {
  useNoIndex();
  usePageTitle('Progres Pesanan');
  const query = usePublicOverview();
  const [keyword, setKeyword] = useState('');

  const visibleOrders = useMemo(
    () => (query.data?.orders ?? []).filter((order) => matchesSearch(order, keyword)),
    [query.data, keyword],
  );

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <p className="text-xs font-bold tracking-[0.16em] text-wood">PROGRES PESANAN</p>
      <h1 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">Pesanan Anda sudah sampai mana?</h1>
      <p className="mt-2 max-w-2xl text-muted">Cari dengan kode pesanan atau nama barang. Halaman ini diperbarui otomatis.</p>

      <QueryState queries={[query]}>
        {() => (
          <div className="mt-6 space-y-5">
            <StageSummary counts={query.data.stage_counts} />

            <div className="relative">
              <Search aria-hidden="true" size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <Input
                type="search"
                aria-label="Cari kode pesanan atau nama barang"
                placeholder="Cari kode pesanan atau nama barang"
                value={keyword}
                onChange={(event) => setKeyword(event.target.value)}
                className="pl-10"
              />
            </div>

            {visibleOrders.length === 0 ? (
              <EmptyState
                title="Pesanan tidak ditemukan"
                description={keyword ? 'Periksa lagi kode pesanan atau nama barang yang Anda ketik.' : 'Belum ada pesanan yang sedang berjalan.'}
              />
            ) : (
              <ul className="grid gap-4 lg:grid-cols-2">
                {visibleOrders.map((order) => (
                  <li key={order.order_code}><OrderProgressCard order={order} /></li>
                ))}
              </ul>
            )}
          </div>
        )}
      </QueryState>
    </div>
  );
}
