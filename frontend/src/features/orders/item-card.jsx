import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ImagePlus, Trash2 } from 'lucide-react';
import { json, useAction } from '@/services/queries.js';
import { resolveApiUrl } from '@/services/api.js';
import { Card, Details } from '@/components/ui/card.jsx';
import { Button } from '@/components/ui/button.jsx';
import { ConfirmDialog, Dialog, FormActions } from '@/components/ui/dialog.jsx';
import { Field, Textarea } from '@/components/ui/field.jsx';
import { StatusBadge } from '@/components/ui/badge.jsx';
import { useToast } from '@/components/feedback/toast.jsx';
import { ItemFields } from './form-fields.jsx';
import { ComplexityPanel } from './complexity-panel.jsx';
import { itemDefaults, itemPayload, itemSchema } from './schemas.js';
import { checkImage, IMAGE_ACCEPT, IMAGE_HINT, uploadImage } from './reference-image.js';
import { formatDateTime, formatDimensions } from '@/lib/format.js';

const NEXT = {
  NEW: ['IN_PRODUCTION', 'Mulai produksi', 'Spesifikasi dan foto akan terkunci, dan produk baru tidak dapat ditambahkan ke pesanan ini.'],
  IN_PRODUCTION: ['READY_TO_SHIP', 'Tandai siap kirim', 'Produk akan ditandai selesai diproduksi.'],
};

export function ItemDialog({ item, orderId, onClose }) {
  const { register, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(itemSchema), defaultValues: itemDefaults(item) });
  const save = useAction(
    (values) => (item ? json('PUT', `/order-items/${item.id}`, itemPayload(values)) : json('POST', `/orders/${orderId}/items`, itemPayload(values))),
    'Produk disimpan.',
  );
  return (
    <Dialog title={item ? 'Ubah produk' : 'Tambah produk'} onClose={onClose}>
      <form noValidate className="space-y-4" onSubmit={handleSubmit((values) => save.mutate(values, { onSuccess: onClose }))}>
        <ItemFields register={register} errors={errors} />
        <FormActions onCancel={onClose} pending={save.isPending} />
      </form>
    </Dialog>
  );
}

function NotesDialog({ item, onClose }) {
  const { register, handleSubmit } = useForm({ defaultValues: { production_notes: item.production_notes ?? '' } });
  const save = useAction((values) => json('PUT', `/order-items/${item.id}`, values), 'Catatan produksi disimpan.');
  return (
    <Dialog title="Catatan produksi" onClose={onClose}>
      <form className="space-y-4" onSubmit={handleSubmit((values) => save.mutate(values, { onSuccess: onClose }))}>
        <Field label={item.product_name}><Textarea {...register('production_notes')} /></Field>
        <FormActions onCancel={onClose} pending={save.isPending} />
      </form>
    </Dialog>
  );
}

function ReferenceImage({ item, editable }) {
  const notify = useToast();
  const [confirming, setConfirming] = useState(false);
  const [broken, setBroken] = useState(false);
  const upload = useAction((file) => uploadImage(item.id, file), 'Foto referensi diunggah.');
  const remove = useAction(() => json('DELETE', `/order-items/${item.id}/reference-image`), 'Foto referensi dihapus.');
  const url = item.reference_image_url && resolveApiUrl(item.reference_image_url);
  // Parameter versi memaksa browser memuat ulang foto setelah diganti.
  const source = url && `${url}${url.includes('?') ? '&' : '?'}v=${encodeURIComponent(item.updated_at)}`;

  const choose = (event) => {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    const problem = checkImage(file);
    if (problem) return notify(problem, 'error');
    setBroken(false);
    upload.mutate(file);
  };

  return (
    <div className="min-w-0">
      {source && !broken ? (
        <a href={source} target="_blank" rel="noreferrer">
          <img src={source} alt={`Foto referensi ${item.product_name}`} onError={() => setBroken(true)} className="aspect-4/3 w-full rounded-xl border border-border object-cover" />
        </a>
      ) : (
        <div className="flex aspect-4/3 w-full items-center justify-center rounded-xl border border-dashed border-border bg-surface-muted p-3 text-center text-xs text-muted">
          {url ? 'Foto tidak dapat dimuat' : 'Belum ada foto referensi'}
        </div>
      )}
      {item.reference_image_name && <p className="mt-1 break-all text-xs text-muted">{item.reference_image_name}</p>}
      {editable && (
        <div className="mt-2 flex flex-wrap gap-2">
          <label className="inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-lg border border-border px-3 text-sm font-semibold focus-within:ring-2 focus-within:ring-primary">
            <ImagePlus aria-hidden="true" size={16} /> {upload.isPending ? 'Mengunggah…' : url ? 'Ganti foto' : 'Unggah foto'}
            <input type="file" accept={IMAGE_ACCEPT} className="sr-only" disabled={upload.isPending} onChange={choose} />
          </label>
          {url && <Button variant="ghost" size="sm" onClick={() => setConfirming(true)}>Hapus foto</Button>}
          <p className="w-full text-xs text-muted">{IMAGE_HINT}</p>
        </div>
      )}
      {confirming && <ConfirmDialog title="Hapus foto?" message="Foto referensi akan dihapus permanen." confirmLabel="Hapus" destructive onClose={() => setConfirming(false)} onConfirm={() => remove.mutateAsync().catch(() => {})} />}
    </div>
  );
}

export function ProductionActions({ item }) {
  const [dialog, setDialog] = useState(null);
  const advance = useAction((status) => json('PUT', `/order-items/${item.id}`, { production_status: status }), 'Status produksi diperbarui.');
  const next = NEXT[item.production_status];
  return (
    <div className="flex flex-wrap gap-2">
      {next && <Button size="sm" onClick={() => setDialog('advance')}>{next[1]}</Button>}
      <Button size="sm" variant="secondary" onClick={() => setDialog('notes')}>Catatan produksi</Button>
      {dialog === 'advance' && <ConfirmDialog title={`${next[1]}?`} message={`${next[2]} Status tidak dapat dikembalikan.`} confirmLabel={next[1]} onClose={() => setDialog(null)} onConfirm={() => advance.mutateAsync(next[0]).catch(() => {})} />}
      {dialog === 'notes' && <NotesDialog item={item} onClose={() => setDialog(null)} />}
    </div>
  );
}

export function ItemCard({ item, order, canDelete }) {
  const [dialog, setDialog] = useState(null);
  const remove = useAction(() => json('DELETE', `/order-items/${item.id}`), 'Produk dihapus.');
  const open = !order.completed_at;
  const editable = open && item.production_status === 'NEW';

  return (
    <Card>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="min-w-0 break-words font-display text-base font-bold">{item.product_name}</h3>
        <StatusBadge status={item.production_status} label={item.production_status === 'NEW' ? 'Belum Diproduksi' : undefined} />
      </div>
      <div className="grid gap-4 sm:grid-cols-[13rem_minmax(0,1fr)]">
        <ReferenceImage item={item} editable={editable} />
        <div className="min-w-0 space-y-4">
          <Details items={[
            ['Jumlah', `${item.quantity} unit`],
            ['Ukuran (P × L × T)', formatDimensions(item)],
            ['Deskripsi', item.product_description],
            ['Bahan dan finishing', item.material_description],
            ['Catatan referensi', item.reference_notes],
            ['Catatan produksi', item.production_notes],
            ['Mulai produksi', formatDateTime(item.production_started_at)],
            ['Selesai produksi', formatDateTime(item.production_completed_at)],
          ]} />
          <ComplexityPanel item={item} order={order} canEdit={open} />
          {open && <ProductionActions item={item} />}
          {editable && (
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="secondary" onClick={() => setDialog('edit')}>Ubah spesifikasi</Button>
              {canDelete && <Button size="sm" variant="ghost" onClick={() => setDialog('delete')}><Trash2 size={16} /> Hapus produk</Button>}
            </div>
          )}
        </div>
      </div>
      {dialog === 'edit' && <ItemDialog item={item} onClose={() => setDialog(null)} />}
      {dialog === 'delete' && <ConfirmDialog title="Hapus produk?" message={`${item.product_name} dan fotonya akan dihapus permanen.`} confirmLabel="Hapus" destructive onClose={() => setDialog(null)} onConfirm={() => remove.mutateAsync().catch(() => {})} />}
    </Card>
  );
}
