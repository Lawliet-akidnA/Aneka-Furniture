import { useState } from 'react';
import { Button } from '@/components/ui/button.jsx';
import { ConfirmDialog } from '@/components/ui/dialog.jsx';
import { json, useAction } from '@/services/queries.js';
import { DeliveryDialog } from './delivery-dialog.jsx';

export function DeliveryActions({ delivery }) {
  const [dialog, setDialog] = useState(null);
  const advance = useAction((status) => json('PUT', `/deliveries/${delivery.id}`, {
    scheduled_date: delivery.scheduled_date,
    delivery_address: delivery.delivery_address,
    delivery_notes: delivery.delivery_notes,
    delivery_status: status,
  }), 'Status pengiriman diperbarui.');
  const complete = useAction(() => json('PUT', `/orders/${delivery.order_id}/completion`), 'Pesanan dikonfirmasi selesai.');

  if (delivery.completed_at) return <span className="text-sm text-muted">Pesanan selesai</span>;

  const step = {
    READY_TO_SHIP: ['Kirim sekarang', 'Tanggal dan alamat akan terkunci. Status tidak dapat dikembalikan.', () => advance.mutateAsync('IN_TRANSIT')],
    IN_TRANSIT: ['Tandai terkirim', 'Barang sudah diterima di alamat tujuan. Status tidak dapat dikembalikan.', () => advance.mutateAsync('DELIVERED')],
    DELIVERED: ['Konfirmasi selesai', 'Pesanan akan ditutup dan tidak dapat diubah lagi.', () => complete.mutateAsync()],
  }[delivery.delivery_status];

  return (
    <div className="flex flex-wrap justify-end gap-2 md:justify-start">
      <Button size="sm" onClick={() => setDialog('step')}>{step[0]}</Button>
      <Button size="sm" variant="secondary" onClick={() => setDialog('edit')}>Ubah</Button>
      {dialog === 'step' && <ConfirmDialog title={`${step[0]}?`} message={step[1]} confirmLabel={step[0]} onClose={() => setDialog(null)} onConfirm={() => step[2]().catch(() => {})} />}
      {dialog === 'edit' && <DeliveryDialog delivery={delivery} onClose={() => setDialog(null)} />}
    </div>
  );
}
