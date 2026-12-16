import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Dialog, FormActions } from '@/components/ui/dialog.jsx';
import { Field, Input, Textarea } from '@/components/ui/field.jsx';
import { json, useAction } from '@/services/queries.js';

const schema = z.object({
  customer_name: z.string().trim().min(1, 'Nama pelanggan wajib diisi.').max(150, 'Maksimal 150 karakter.'),
  phone: z.string().trim().min(1, 'Nomor telepon wajib diisi.').max(30, 'Maksimal 30 karakter.'),
  address: z.string(),
});

export function CustomerDialog({ customer, onClose, onSaved }) {
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      customer_name: customer?.customer_name ?? '',
      phone: customer?.phone ?? '',
      address: customer?.address ?? '',
    },
  });
  const save = useAction(
    (values) => (customer ? json('PUT', `/customers/${customer.id}`, values) : json('POST', '/customers', values)),
    'Data pelanggan disimpan.',
  );

  const submit = handleSubmit((values) => save.mutate(values, {
    onSuccess: (response) => { onSaved?.(response.data); onClose(); },
  }));

  return (
    <Dialog title={customer ? 'Ubah pelanggan' : 'Tambah pelanggan'} onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <Field label="Nama pelanggan" required error={errors.customer_name?.message}><Input {...register('customer_name')} /></Field>
        <Field label="Nomor telepon" required error={errors.phone?.message}><Input type="tel" inputMode="tel" {...register('phone')} /></Field>
        <Field label="Alamat"><Textarea {...register('address')} /></Field>
        <FormActions onCancel={onClose} pending={save.isPending} />
      </form>
    </Dialog>
  );
}
