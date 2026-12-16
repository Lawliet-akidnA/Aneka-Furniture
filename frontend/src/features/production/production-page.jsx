import { useState } from 'react';
import { Link } from 'react-router';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useOrder, useOrders } from '@/services/queries.js';
import { Card, PageHeader } from '@/components/ui/card.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Input, Select } from '@/components/ui/field.jsx';
import { StatusBadge } from '@/components/ui/badge.jsx';
import { EmptyState, QueryState } from '@/components/feedback/states.jsx';
import { ProductionActions } from '@/features/orders/item-card.jsx';
import { formatDate, formatDimensions, matches } from '@/lib/format.js';

function Items({ orderId }) {
  const query = useOrder(String(orderId));
  return (
    <QueryState queries={[query]}>
      {() => (
        <ul className="mt-3 divide-y divide-border border-t border-border">
          {query.data.items.map((item) => (
            <li key={item.id} className="space-y-2 py-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="min-w-0 break-words font-semibold">{item.product_name} <span className="font-normal text-muted">· {item.quantity} unit {formatDimensions(item) && `· ${formatDimensions(item)}`}</span></p>
                <StatusBadge status={item.production_status} label={item.production_status === 'NEW' ? 'Belum Diproduksi' : undefined} />
              </div>
              {item.production_notes && <p className="whitespace-pre-line break-words text-muted">{item.production_notes}</p>}
              <ProductionActions item={item} />
            </li>
          ))}
        </ul>
      )}
    </QueryState>
  );
}

function OrderProgress({ order }) {
  const [expanded, setExpanded] = useState(false);
  const percent = order.item_count ? Math.round((order.ready_to_ship_item_count / order.item_count) * 100) : 0;
  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <Link to={`/admin/orders/${order.id}`} className="break-all font-semibold text-primary underline">{order.order_code}</Link>
          <p className="text-sm text-muted">{order.customer_name} · target {formatDate(order.target_delivery_date)}</p>
        </div>
        <StatusBadge status={order.overall_production_status} />
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface-muted" role="progressbar" aria-label="Produk siap kirim" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full bg-primary" style={{ width: `${percent}%` }} />
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted">{order.new_item_count} belum · {order.in_production_item_count} diproduksi · {order.ready_to_ship_item_count} siap</p>
        <Button variant="ghost" size="sm" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />} {expanded ? 'Tutup' : 'Lihat produk'}
        </Button>
      </div>
      {expanded && <Items orderId={order.id} />}
    </Card>
  );
}

export default function ProductionPage() {
  const query = useOrders();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  return (
    <>
      <PageHeader title="Monitoring Produksi" description="Pesanan aktif, diurutkan berdasarkan target pengiriman terdekat." />
      <div className="mb-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_14rem] md:max-w-2xl">
        <Input type="search" aria-label="Cari produksi" placeholder="Cari kode atau pelanggan" value={search} onChange={(event) => setSearch(event.target.value)} />
        <Select aria-label="Filter status" value={status} onChange={(event) => setStatus(event.target.value)}>
          <option value="">Semua status</option>
          <option value="NEW">Pesanan baru</option>
          <option value="IN_PROGRESS">Dalam proses produksi</option>
          <option value="READY_TO_SHIP">Siap kirim</option>
        </Select>
      </div>
      <QueryState queries={[query]}>
        {() => {
          const rows = query.data
            .filter((order) => !order.completed_at && matches(search, order.order_code, order.customer_name) && (!status || order.overall_production_status === status))
            .sort((a, b) => a.target_delivery_date.localeCompare(b.target_delivery_date));
          if (!rows.length) return <EmptyState title="Tidak ada pekerjaan produksi" />;
          return <div className="grid items-start gap-3 xl:grid-cols-2">{rows.map((order) => <OrderProgress key={order.id} order={order} />)}</div>;
        }}
      </QueryState>
    </>
  );
}
