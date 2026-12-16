import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Dialog, FormActions } from '@/components/ui/dialog.jsx';
import { Field, Input, Textarea } from '@/components/ui/field.jsx';
import { json, useAction } from '@/services/queries.js';
import { todayString } from '@/lib/format.js';

const schema = z.object({
  scheduled_date: z.string().min(1, 'Tanggal wajib diisi.'),
  delivery_address: z.string().trim().min(1, 'Alamat tujuan wajib diisi.'),
  delivery_notes: z.string(),
});

// Tanpa `delivery` = membuat jadwal baru untuk `order`.
export function DeliveryDialog({ delivery, order, onClose }) {
  const locked = Boolean(delivery) && delivery.delivery_status !== 'READY_TO_SHIP';
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      scheduled_date: delivery?.scheduled_date ?? (order.target_delivery_date >= todayString() ? order.target_delivery_date : todayString()),
      delivery_address: delivery?.delivery_address ?? order.customer_address ?? '',
      delivery_notes: delivery?.delivery_notes ?? '',
    },
  });
  const save = useAction(
    (values) => (delivery
      ? json('PUT', `/deliveries/${delivery.id}`, { ...values, delivery_status: delivery.delivery_status })
      : json('POST', '/deliveries', { ...values, order_id: String(order.id) })),
    'Jadwal pengiriman disimpan.',
  );

  return (
    <Dialog title={delivery ? 'Ubah pengiriman' : 'Jadwalkan pengiriman'} onClose={onClose}>
      <form noValidate className="space-y-4" onSubmit={handleSubmit((values) => save.mutate(values, { onSuccess: onClose }))}>
        {locked && <p className="rounded-[10px] bg-info-bg px-3 py-2 text-sm text-info-text">Tanggal dan alamat terkunci karena barang sudah dikirim.</p>}
        <Field label="Tanggal pengiriman" required error={errors.scheduled_date?.message}><Input type="date" readOnly={locked} {...register('scheduled_date')} /></Field>
        <Field label="Alamat tujuan" required error={errors.delivery_address?.message}><Textarea readOnly={locked} {...register('delivery_address')} /></Field>
        <Field label="Catatan pengiriman"><Textarea {...register('delivery_notes')} /></Field>
        <FormActions onCancel={onClose} pending={save.isPending} />
      </form>
    </Dialog>
  );
}
