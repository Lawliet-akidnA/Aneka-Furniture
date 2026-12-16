import { useState } from 'react';
import { Link } from 'react-router';
import { useDeliveries, useOrders } from '@/services/queries.js';
import { Card, CardTitle, PageHeader } from '@/components/ui/card.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Input, Select } from '@/components/ui/field.jsx';
import { StatusBadge } from '@/components/ui/badge.jsx';
import { DataList } from '@/components/ui/data-list.jsx';
import { EmptyState, QueryState } from '@/components/feedback/states.jsx';
import { DeliveryActions } from './delivery-actions.jsx';
import { formatDate, matches } from '@/lib/format.js';

const columns = [
  { header: 'Pesanan', cell: (row) => <Link to={`/admin/orders/${row.order_id}`} className="break-all font-semibold text-primary underline">{row.order_code}</Link> },
  { header: 'Pelanggan', cell: (row) => <>{row.customer_name}<br /><a href={`tel:${row.phone}`} className="text-xs text-muted">{row.phone}</a></> },
  { header: 'Jadwal', cell: (row) => formatDate(row.scheduled_date) },
  { header: 'Alamat', cell: (row) => <span className="whitespace-pre-line">{row.delivery_address}</span> },
  { header: 'Status', cell: (row) => <StatusBadge status={row.completed_at ? 'COMPLETED' : row.delivery_status} label={row.delivery_status === 'READY_TO_SHIP' ? 'Siap Dikirim' : undefined} /> },
  { header: 'Aksi', cell: (row) => <DeliveryActions delivery={row} /> },
];

export default function DeliveriesPage() {
  const deliveries = useDeliveries();
  const orders = useOrders();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');

  return (
    <>
      <PageHeader title="Pengiriman" description="Jadwal, alamat tujuan, dan status pengiriman." />
      <QueryState queries={[deliveries, orders]}>
        {() => {
          const scheduled = new Set(deliveries.data.map((row) => String(row.order_id)));
          const waiting = orders.data.filter((order) => !order.completed_at && order.overall_production_status === 'READY_TO_SHIP' && !scheduled.has(String(order.id)));
          const rows = deliveries.data.filter((row) =>
            matches(search, row.order_code, row.customer_name, row.delivery_address) &&
            (!status || (row.completed_at ? 'COMPLETED' : row.delivery_status) === status));
          return (
            <div className="space-y-5">
              {waiting.length > 0 && (
                <Card>
                  <CardTitle>Siap dijadwalkan ({waiting.length})</CardTitle>
                  <ul className="divide-y divide-border">
                    {waiting.map((order) => (
                      <li key={order.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                        <span className="min-w-0 break-words"><strong>{order.customer_name}</strong><span className="block text-xs text-muted">{order.order_code} · target {formatDate(order.target_delivery_date)}</span></span>
                        <Button asChild size="sm"><Link to={`/admin/orders/${order.id}`}>Jadwalkan</Link></Button>
                      </li>
                    ))}
                  </ul>
                </Card>
              )}
              <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_14rem] md:max-w-2xl">
                <Input type="search" aria-label="Cari pengiriman" placeholder="Cari kode, pelanggan, atau alamat" value={search} onChange={(event) => setSearch(event.target.value)} />
                <Select aria-label="Filter status" value={status} onChange={(event) => setStatus(event.target.value)}>
                  <option value="">Semua status</option>
                  <option value="READY_TO_SHIP">Siap dikirim</option>
                  <option value="IN_TRANSIT">Dalam pengiriman</option>
                  <option value="DELIVERED">Terkirim</option>
                  <option value="COMPLETED">Selesai</option>
                </Select>
              </div>
              {rows.length ? <DataList columns={columns} rows={rows} /> : <EmptyState title={search || status ? 'Pengiriman tidak ditemukan' : 'Belum ada jadwal pengiriman'} description="Jadwal dibuat setelah seluruh produk dalam pesanan siap kirim." />}
            </div>
          );
        }}
      </QueryState>
    </>
  );
}
