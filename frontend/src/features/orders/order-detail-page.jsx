import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus } from 'lucide-react';
import { json, useAction, useCustomers, useDeliveries, useOrder } from '@/services/queries.js';
import { Card, CardTitle, Details, PageHeader } from '@/components/ui/card.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Dialog, FormActions } from '@/components/ui/dialog.jsx';
import { OrderStatusBadge, StatusBadge } from '@/components/ui/badge.jsx';
import { LoadingState, QueryState } from '@/components/feedback/states.jsx';
import { DeliveryActions } from '@/features/deliveries/delivery-actions.jsx';
import { DeliveryDialog } from '@/features/deliveries/delivery-dialog.jsx';
import { OrderFields } from './form-fields.jsx';
import { ItemCard, ItemDialog } from './item-card.jsx';
import { orderShape, targetNotBeforeOrder } from './schemas.js';
import { formatDate, formatDateTime, formatMoney } from '@/lib/format.js';

const schema = z.object(orderShape).refine(...targetNotBeforeOrder);

function OrderForm({ order, customers, onClose }) {
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      customer_id: String(order.customer_id), order_date: order.order_date,
      target_delivery_date: order.target_delivery_date, dp_amount: String(order.dp_amount ?? ''), notes: order.notes ?? '',
    },
  });
  const save = useAction((values) => json('PUT', `/orders/${order.id}`, { ...values, dp_amount: values.dp_amount || '0' }), 'Pesanan diperbarui.');
  return (
    <form noValidate className="space-y-4" onSubmit={handleSubmit((values) => save.mutate(values, { onSuccess: onClose }))}>
      <OrderFields register={register} errors={errors} customers={customers} />
      <FormActions onCancel={onClose} pending={save.isPending} />
    </form>
  );
}

function EditOrderDialog({ order, onClose }) {
  const customers = useCustomers();
  return (
    <Dialog title="Ubah informasi pesanan" onClose={onClose}>
      {customers.data ? <OrderForm order={order} customers={customers.data} onClose={onClose} /> : <LoadingState />}
    </Dialog>
  );
}

export default function OrderDetailPage() {
  const { id } = useParams();
  const orderQuery = useOrder(id);
  const deliveries = useDeliveries();
  const [dialog, setDialog] = useState(null);

  return (
    <QueryState queries={[orderQuery, deliveries]}>
      {() => {
        const order = orderQuery.data;
        const found = deliveries.data.find((row) => String(row.order_id) === String(order.id));
        const delivery = found && { ...found, completed_at: order.completed_at };
        const open = !order.completed_at;
        const started = order.in_production_item_count + order.ready_to_ship_item_count > 0;
        const ready = order.item_count > 0 && order.ready_to_ship_item_count === order.item_count;

        return (
          <div className="space-y-5">
            <PageHeader
              title={order.order_code}
              description={`Pesanan ${order.customer_name}`}
              action={<>
                <Button asChild variant="secondary"><Link to="/admin/orders">Kembali</Link></Button>
                {open && !delivery && <Button variant="secondary" onClick={() => setDialog('edit')}>Ubah pesanan</Button>}
              </>}
            />
            <Card>
              <CardTitle action={<OrderStatusBadge order={order} />}>Informasi pesanan</CardTitle>
              <Details items={[
                ['Pelanggan', <Link key="c" className="text-primary underline" to={`/admin/customers/${order.customer_id}`}>{order.customer_name}</Link>],
                ['Telepon', order.phone],
                ['Tanggal pesanan', formatDate(order.order_date)],
                ['Target pengiriman', formatDate(order.target_delivery_date)],
                ['Uang muka (DP)', formatMoney(order.dp_amount)],
                ['Alamat pelanggan', order.customer_address],
                ['Catatan', order.notes],
                ['Selesai pada', formatDateTime(order.completed_at)],
              ]} />
            </Card>

            <Card>
              <CardTitle action={delivery && <StatusBadge status={delivery.delivery_status} label={delivery.delivery_status === 'READY_TO_SHIP' ? 'Siap Dikirim' : undefined} />}>Pengiriman</CardTitle>
              {delivery ? (
                <div className="space-y-4">
                  <Details items={[
                    ['Jadwal', formatDate(delivery.scheduled_date)],
                    ['Alamat tujuan', delivery.delivery_address],
                    ['Catatan', delivery.delivery_notes],
                    ['Diterima pada', formatDateTime(delivery.delivered_at)],
                  ]} />
                  <DeliveryActions delivery={delivery} />
                </div>
              ) : open && ready ? (
                <Button onClick={() => setDialog('delivery')}>Jadwalkan pengiriman</Button>
              ) : (
                <p className="text-sm text-muted">Pengiriman dapat dijadwalkan setelah seluruh produk siap kirim.</p>
              )}
            </Card>

            <div className="space-y-3">
              <CardTitle action={open && !started && <Button size="sm" onClick={() => setDialog('item')}><Plus size={16} /> Tambah produk</Button>}>
                Produk ({order.item_count})
              </CardTitle>
              {order.items.map((item) => <ItemCard key={item.id} item={item} order={order} canDelete={order.item_count > 1} />)}
            </div>

            {dialog === 'edit' && <EditOrderDialog order={order} onClose={() => setDialog(null)} />}
            {dialog === 'item' && <ItemDialog orderId={order.id} onClose={() => setDialog(null)} />}
            {dialog === 'delivery' && <DeliveryDialog order={order} onClose={() => setDialog(null)} />}
          </div>
        );
      }}
    </QueryState>
  );
}
