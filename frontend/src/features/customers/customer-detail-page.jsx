import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { useCustomer, useOrders } from '@/services/queries.js';
import { Card, CardTitle, Details, PageHeader } from '@/components/ui/card.jsx';
import { Button } from '@/components/ui/button.jsx';
import { EmptyState, QueryState } from '@/components/feedback/states.jsx';
import { OrderTable } from '@/features/orders/order-table.jsx';
import { CustomerDialog } from './customer-dialog.jsx';

export default function CustomerDetailPage() {
  const { id } = useParams();
  const customer = useCustomer(id);
  const orders = useOrders();
  const [editing, setEditing] = useState(false);

  return (
    <QueryState queries={[customer, orders]}>
      {() => {
        const rows = orders.data.filter((order) => String(order.customer_id) === id);
        return (
          <div className="space-y-5">
            <PageHeader
              title={customer.data.customer_name}
              description="Informasi dan riwayat pesanan pelanggan."
              action={<>
                <Button asChild variant="secondary"><Link to="/admin/customers">Kembali</Link></Button>
                <Button variant="secondary" onClick={() => setEditing(true)}>Ubah</Button>
                <Button asChild><Link to={`/admin/orders/new?customer=${id}`}>Buat pesanan</Link></Button>
              </>}
            />
            <Card><Details items={[['Telepon', customer.data.phone], ['Alamat', customer.data.address]]} /></Card>
            <div>
              <CardTitle>Riwayat pesanan</CardTitle>
              {rows.length ? <OrderTable rows={rows} /> : <EmptyState title="Belum ada pesanan" />}
            </div>
            {editing && <CustomerDialog customer={customer.data} onClose={() => setEditing(false)} />}
          </div>
        );
      }}
    </QueryState>
  );
}
