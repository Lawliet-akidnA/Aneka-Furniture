import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import { json, useCustomers } from '@/services/queries.js';
import { Card, CardTitle, PageHeader } from '@/components/ui/card.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Field, Input } from '@/components/ui/field.jsx';
import { QueryState } from '@/components/feedback/states.jsx';
import { useToast } from '@/components/feedback/toast.jsx';
import { CustomerDialog } from '@/features/customers/customer-dialog.jsx';
import { ItemFields, OrderFields } from './form-fields.jsx';
import { AiPastePanel } from './ai-paste-panel.jsx';
import { emptyItem, itemDefaults, itemPayload, itemSchema, orderShape, targetNotBeforeOrder } from './schemas.js';
import { checkImage, IMAGE_ACCEPT, IMAGE_HINT, uploadImage } from './reference-image.js';
import { todayString } from '@/lib/format.js';

const schema = z.object({ ...orderShape, items: z.array(itemSchema).min(1) }).refine(...targetNotBeforeOrder);

function OrderForm({ customers }) {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const notify = useToast();
  const client = useQueryClient();
  const files = useRef({}); // id field array -> File
  const [addingCustomer, setAddingCustomer] = useState(false);
  const preset = params.get('customer') ?? '';
  const { register, control, handleSubmit, setValue, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      customer_id: customers.some((customer) => String(customer.id) === preset) ? preset : '',
      order_date: todayString(), target_delivery_date: '', dp_amount: '', notes: '',
      items: [emptyItem],
    },
  });
  const { fields, append, remove, replace } = useFieldArray({ control, name: 'items' });

  /**
   * Mengisi form dari draf AI. Pelanggan dicocokkan lewat nama persis
   * (tanpa membedakan huruf besar/kecil); jika tidak pasti, admin memilih manual.
   * Mengembalikan peringatan tambahan khusus sisi form.
   */
  const applyDraft = (draft) => {
    const formWarnings = [];
    const draftName = draft.customer_name?.trim().toLowerCase();
    const matches = draftName
      ? customers.filter((customer) => customer.customer_name.trim().toLowerCase() === draftName)
      : [];

    if (matches.length === 1) {
      setValue('customer_id', String(matches[0].id));
    } else if (matches.length > 1) {
      formWarnings.push({ level: 'warning', field: 'customer_id', message: `Ada beberapa pelanggan bernama "${draft.customer_name}". Pilih yang benar secara manual.` });
    } else if (draft.customer_name) {
      formWarnings.push({ level: 'warning', field: 'customer_id', message: `Pelanggan "${draft.customer_name}" belum terdaftar. Klik "Pelanggan baru" lalu pilih pelanggannya.` });
    }

    setValue('target_delivery_date', draft.target_delivery_date ?? '');
    setValue('dp_amount', draft.dp_amount ?? '');
    setValue('notes', draft.notes ?? '');

    if (draft.items.length > 0) {
      files.current = {};
      replace(draft.items.map(itemDefaults));
    }

    return formWarnings;
  };

  const submit = handleSubmit(async (values) => {
    const photos = fields.map((field) => files.current[field.id]);
    const invalid = photos.map((file) => file && checkImage(file)).find(Boolean);
    if (invalid) return notify(invalid, 'error');

    let order;
    try {
      const response = await json('POST', '/orders', {
        ...values,
        dp_amount: values.dp_amount || '0',
        items: values.items.map(itemPayload),
      });
      order = response.data;
    } catch (error) {
      if (error.status === 401) window.dispatchEvent(new Event('auth:expired'));
      return notify(error.message, 'error');
    }

    // Foto diunggah setelah produk tercipta; kegagalan tidak membatalkan pesanan.
    let failed = 0;
    for (const [index, file] of photos.entries()) {
      if (!file) continue;
      try { await uploadImage(order.items[index].id, file); } catch { failed += 1; }
    }
    notify(failed ? `Pesanan dibuat, tetapi ${failed} foto gagal diunggah. Unggah ulang dari detail pesanan.` : 'Pesanan berhasil dibuat.', failed ? 'error' : 'success');
    await client.invalidateQueries();
    navigate(`/admin/orders/${order.id}`);
  });

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <AiPastePanel onApply={applyDraft} />

      <Card>
        <CardTitle action={<Button type="button" variant="secondary" size="sm" onClick={() => setAddingCustomer(true)}><Plus size={16} /> Pelanggan baru</Button>}>Informasi pesanan</CardTitle>
        <OrderFields register={register} errors={errors} customers={customers} />
      </Card>

      {fields.map((field, index) => (
        <Card key={field.id}>
          <CardTitle action={fields.length > 1 && (
            <Button type="button" variant="ghost" size="sm" onClick={() => { delete files.current[field.id]; remove(index); }}><Trash2 size={16} /> Hapus</Button>
          )}>Produk {index + 1}</CardTitle>
          <ItemFields register={register} errors={errors.items?.[index]} prefix={`items.${index}.`} />
          <Field label="Foto referensi (opsional)" hint={IMAGE_HINT} className="mt-4">
            <Input type="file" accept={IMAGE_ACCEPT} className="py-2" onChange={(event) => { files.current[field.id] = event.target.files[0]; }} />
          </Field>
        </Card>
      ))}

      <Button type="button" variant="secondary" className="w-full" onClick={() => append(emptyItem)}><Plus size={18} /> Tambah produk</Button>
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button asChild variant="secondary"><Link to="/admin/orders">Batal</Link></Button>
        <Button type="submit" disabled={isSubmitting}>{isSubmitting ? 'Menyimpan…' : 'Simpan pesanan'}</Button>
      </div>

      {addingCustomer && (
        <CustomerDialogPortal
          onClose={() => setAddingCustomer(false)}
          onSaved={async (customer) => {
            await client.invalidateQueries({ queryKey: ['customers'] });
            setValue('customer_id', String(customer.id), { shouldValidate: true });
          }}
        />
      )}
    </form>
  );
}

// Dialog pelanggan memiliki <form> sendiri, jadi dirender di luar form pesanan.
function CustomerDialogPortal(props) {
  return createPortal(<div onSubmit={(event) => event.stopPropagation()}><CustomerDialog {...props} /></div>, document.body);
}

export default function OrderNewPage() {
  const customers = useCustomers();
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Buat pesanan" description="Catat pesanan custom beserta spesifikasi produknya." />
      <QueryState queries={[customers]}>{() => <OrderForm customers={customers.data} />}</QueryState>
    </div>
  );
}
