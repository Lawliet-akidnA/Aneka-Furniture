import { Link } from 'react-router';
import { useDashboard } from '@/services/queries.js';
import { Card, CardTitle, PageHeader } from '@/components/ui/card.jsx';
import { Badge, StatusBadge } from '@/components/ui/badge.jsx';
import { Button } from '@/components/ui/button.jsx';
import { QueryState } from '@/components/feedback/states.jsx';
import { formatDate, formatDateTime } from '@/lib/format.js';

function List({ items, empty }) {
  if (!items.length) return <p className="text-sm text-muted">{empty}</p>;
  return <ul className="divide-y divide-border">{items}</ul>;
}

function Row({ to, title, subtitle, badge }) {
  return (
    <li>
      <Link to={to} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm hover:bg-surface-muted">
        <span className="min-w-0">
          <span className="block break-words font-semibold">{title}</span>
          <span className="block break-words text-xs text-muted">{subtitle}</span>
        </span>
        {badge}
      </Link>
    </li>
  );
}

export default function DashboardPage() {
  const query = useDashboard();
  return (
    <>
      <PageHeader title="Dashboard" description="Ringkasan pesanan, produksi, dan pengiriman." action={<Button asChild><Link to="/admin/orders/new">Buat pesanan</Link></Button>} />
      <QueryState queries={[query]}>
        {() => {
          const data = query.data;
          const stats = data.statistics;
          const production = data.production_summary;
          const cards = [
            ['Total pesanan', stats.total_orders],
            ['Pesanan baru', stats.new_orders],
            ['Dalam produksi', stats.in_progress_orders],
            ['Siap kirim', stats.ready_to_ship_orders],
            ['Dalam pengiriman', stats.in_transit_deliveries],
            ['Menunggu konfirmasi', stats.delivered_pending_confirmation],
            ['Pengiriman terlambat', stats.overdue_deliveries],
            ['Pesanan selesai', stats.completed_orders],
          ];
          return (
            <div className="space-y-5">
              <ul className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                {cards.map(([label, value]) => (
                  <li key={label} className="rounded-2xl border border-border bg-surface p-4">
                    <p className="text-xs text-muted sm:text-sm">{label}</p>
                    <p className="mt-1 font-display text-2xl font-bold tabular-nums sm:text-3xl">{value}</p>
                  </li>
                ))}
              </ul>

              <Card>
                <CardTitle action={<Link to="/admin/production" className="text-sm font-semibold text-primary underline">Monitoring produksi</Link>}>Produksi aktif</CardTitle>
                <div className="grid gap-3 sm:grid-cols-3">
                  {[['NEW', 'Belum diproduksi', production.new_items, production.new_units], ['IN_PRODUCTION', 'Sedang diproduksi', production.in_production_items, production.in_production_units], ['READY_TO_SHIP', 'Siap kirim', production.ready_to_ship_items, production.ready_to_ship_units]].map(([status, label, items, units]) => (
                    <div key={status} className="rounded-xl bg-surface-muted p-3">
                      <StatusBadge status={status} label={label} />
                      <p className="mt-2 text-sm"><strong className="text-xl tabular-nums">{items}</strong> produk · {units} unit</p>
                    </div>
                  ))}
                </div>
              </Card>

              <div className="grid gap-5 xl:grid-cols-2">
                <Card>
                  <CardTitle>Pesanan terbaru</CardTitle>
                  <List empty="Belum ada pesanan." items={data.recent_orders.map((order) => (
                    <Row key={order.id} to={`/admin/orders/${order.id}`} title={order.customer_name} subtitle={`${order.order_code} · target ${formatDate(order.target_delivery_date)}`} badge={<StatusBadge status={order.completed_at ? 'COMPLETED' : order.overall_production_status} />} />
                  ))} />
                </Card>
                <Card>
                  <CardTitle>Jadwal pengiriman mendatang</CardTitle>
                  <List empty="Tidak ada jadwal mendatang." items={data.upcoming_deliveries.map((delivery) => (
                    <Row key={delivery.id} to={`/admin/orders/${delivery.order_id}`} title={delivery.customer_name} subtitle={`${formatDate(delivery.scheduled_date)} · ${delivery.delivery_address}`} badge={<StatusBadge status={delivery.delivery_status} />} />
                  ))} />
                </Card>
                <Card>
                  <CardTitle>Pengiriman terlambat</CardTitle>
                  <List empty="Tidak ada pengiriman terlambat." items={data.overdue_deliveries.map((delivery) => (
                    <Row key={delivery.id} to={`/admin/orders/${delivery.order_id}`} title={delivery.customer_name} subtitle={`${delivery.order_code} · jadwal ${formatDate(delivery.scheduled_date)}`} badge={<Badge tone="danger">Terlambat {delivery.overdue_days} hari</Badge>} />
                  ))} />
                </Card>
                <Card>
                  <CardTitle>Menunggu konfirmasi selesai</CardTitle>
                  <List empty="Tidak ada pesanan yang menunggu." items={data.pending_completion_orders.map((order) => (
                    <Row key={order.order_id} to={`/admin/orders/${order.order_id}`} title={order.customer_name} subtitle={`${order.order_code} · diterima ${formatDateTime(order.delivered_at)}`} badge={<Badge tone="warning">Konfirmasi</Badge>} />
                  ))} />
                </Card>
              </div>
            </div>
          );
        }}
      </QueryState>
    </>
  );
}
