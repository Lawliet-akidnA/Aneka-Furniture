import { Link, useSearchParams } from 'react-router';
import { Plus } from 'lucide-react';
import { useOrders } from '@/services/queries.js';
import { PageHeader } from '@/components/ui/card.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Input, Select } from '@/components/ui/field.jsx';
import { EmptyState, QueryState } from '@/components/feedback/states.jsx';
import { OrderTable } from './order-table.jsx';
import { matches } from '@/lib/format.js';

export default function OrdersPage() {
  const query = useOrders();
  const [params, setParams] = useSearchParams();
  const search = params.get('q') ?? '';
  const status = params.get('status') ?? '';

  const update = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    setParams(next, { replace: true });
  };

  return (
    <>
      <PageHeader title="Pesanan" description="Seluruh pesanan custom." action={<Button asChild><Link to="/admin/orders/new"><Plus size={18} /> Buat pesanan</Link></Button>} />
      <div className="mb-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_14rem] md:max-w-2xl">
        <Input type="search" aria-label="Cari pesanan" placeholder="Cari kode atau pelanggan" value={search} onChange={(event) => update('q', event.target.value)} />
        <Select aria-label="Filter status" value={status} onChange={(event) => update('status', event.target.value)}>
          <option value="">Semua status</option>
          <option value="NEW">Pesanan baru</option>
          <option value="IN_PROGRESS">Dalam proses produksi</option>
          <option value="READY_TO_SHIP">Siap kirim</option>
          <option value="COMPLETED">Selesai</option>
        </Select>
      </div>
      <QueryState queries={[query]}>
        {() => {
          const rows = query.data.filter((row) =>
            matches(search, row.order_code, row.customer_name) &&
            (!status || (row.completed_at ? 'COMPLETED' : row.overall_production_status) === status));
          if (!rows.length) return <EmptyState title={search || status ? 'Pesanan tidak ditemukan' : 'Belum ada pesanan'} />;
          return <OrderTable rows={rows} />;
        }}
      </QueryState>
    </>
  );
}
