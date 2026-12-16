import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Gauge } from 'lucide-react';
import { json, useAction, useComplexityOptions } from '@/services/queries.js';
import { Button } from '@/components/ui/button.jsx';
import { Badge } from '@/components/ui/badge.jsx';
import { Dialog, FormActions } from '@/components/ui/dialog.jsx';
import { Field, Input, Select } from '@/components/ui/field.jsx';
import { formatDateTime } from '@/lib/format.js';

const CLASS_TONES = { Rendah: 'success', Sedang: 'warning', Tinggi: 'danger' };
const CLASS_ORDER = ['Rendah', 'Sedang', 'Tinggi'];

const EXPERIMENT_NOTE =
  'Eksperimen: estimasi dari model simulasi (dilatih pada data buatan, belum diverifikasi dengan data nyata toko). Gunakan hanya sebagai gambaran.';

const hasDimensions = (item) => [item.length_cm, item.width_cm, item.height_cm].every((value) => Number(value) > 0);

const toPercent = (value) => (value * 100).toFixed(1);
const formatPercent = (value) => `${toPercent(value).replace('.', ',')}%`;

/** Nilai awal form: isian tersimpan jika ada, jika tidak kosong. */
function toFormDefaults(inputs) {
  return {
    customer_segment: inputs?.customer_segment ?? '',
    product_category: inputs?.product_category ?? '',
    product_type: inputs?.product_type ?? '',
    material_type: inputs?.material_type ?? '',
    finishing_level: inputs?.finishing_level ?? '',
    panel_count: inputs?.panel_count !== undefined ? String(inputs.panel_count) : '',
    design_revision: inputs?.design_revision !== undefined ? String(inputs.design_revision) : '0',
    assembly_service_requested: inputs?.assembly_service_requested ? 'true' : 'false',
  };
}

/** Mengubah nilai form menjadi isi permintaan ke backend. */
function toRequestBody(values) {
  return {
    ml_inputs: {
      customer_segment: values.customer_segment,
      product_category: values.product_category,
      product_type: values.product_type,
      material_type: values.material_type,
      finishing_level: values.finishing_level,
      panel_count: Number(values.panel_count),
      design_revision: Number(values.design_revision),
      assembly_service_requested: values.assembly_service_requested === 'true',
    },
  };
}

function PredictionResult({ prediction }) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={CLASS_TONES[prediction.complexity_class]}>Kompleksitas: {prediction.complexity_class}</Badge>
        <Badge tone="info">Eksperimen</Badge>
      </div>
      <ul className="space-y-1.5" aria-label="Peluang tiap kelas">
        {CLASS_ORDER.map((className) => (
          <li key={className} className="grid grid-cols-[4.5rem_minmax(0,1fr)_3.5rem] items-center gap-2 text-xs">
            <span>{className}</span>
            <span className="h-2 overflow-hidden rounded-full bg-border" aria-hidden="true">
              <span className="block h-full rounded-full bg-primary" style={{ width: `${toPercent(prediction.probabilities[className])}%` }} />
            </span>
            <span className="text-right tabular-nums">{formatPercent(prediction.probabilities[className])}</span>
          </li>
        ))}
      </ul>
      {prediction.warnings?.length > 0 && (
        <ul className="space-y-1 rounded-[10px] bg-warning-bg px-3 py-2 text-xs text-warning-text">
          {prediction.warnings.map((warning) => <li key={warning}><strong>Perlu dicek:</strong> {warning}</li>)}
        </ul>
      )}
      <p className="text-xs text-muted">{EXPERIMENT_NOTE} Dihitung {formatDateTime(prediction.predicted_at)}.</p>
    </div>
  );
}

function ComplexityDialog({ item, options, onClose }) {
  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm({ defaultValues: toFormDefaults(item.ml_inputs) });
  const save = useAction((values) => json('POST', `/order-items/${item.id}/complexity`, toRequestBody(values)), 'Estimasi kompleksitas dihitung.');
  const category = watch('product_category');
  const productTypes = options.product_categories.find((entry) => entry.category === category)?.product_types ?? [];
  const { panel_count: panelLimit, design_revision: revisionLimit } = options.limits;
  const { panel_count: panelRange, design_revision: revisionRange } = options.training_ranges;

  const required = { required: 'Wajib dipilih.' };
  const integerRule = (limit, label) => ({
    required: 'Wajib diisi.',
    validate: (value) => (Number.isInteger(Number(value)) && Number(value) >= limit.min && Number(value) <= limit.max) || `${label} harus bilangan bulat ${limit.min}–${limit.max}.`,
  });

  return (
    <Dialog title={`Estimasi kompleksitas: ${item.product_name}`} onClose={onClose}>
      <form noValidate className="space-y-4" onSubmit={handleSubmit((values) => save.mutate(values, { onSuccess: onClose }))}>
        <p className="rounded-[10px] bg-info-bg px-3 py-2 text-xs text-info-text">{EXPERIMENT_NOTE} Ukuran, jumlah, dan tenggat diambil dari data pesanan.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Segmen pelanggan" required error={errors.customer_segment?.message}>
            <Select {...register('customer_segment', required)}>
              <option value="">Pilih segmen</option>
              {options.customer_segments.map((value) => <option key={value} value={value}>{value}</option>)}
            </Select>
          </Field>
          <Field label="Kategori produk" required error={errors.product_category?.message}>
            <Select {...register('product_category', { ...required, onChange: () => setValue('product_type', '') })}>
              <option value="">Pilih kategori</option>
              {options.product_categories.map((entry) => <option key={entry.category} value={entry.category}>{entry.category}</option>)}
            </Select>
          </Field>
          <Field label="Tipe produk" required error={errors.product_type?.message}>
            <Select disabled={!category} {...register('product_type', required)}>
              <option value="">{category ? 'Pilih tipe' : 'Pilih kategori dulu'}</option>
              {productTypes.map((value) => <option key={value} value={value}>{value}</option>)}
            </Select>
          </Field>
          <Field label="Bahan kayu" required error={errors.material_type?.message}>
            <Select {...register('material_type', required)}>
              <option value="">Pilih bahan</option>
              {options.material_types.map((value) => <option key={value} value={value}>{value}</option>)}
            </Select>
          </Field>
          <Field label="Finishing" required error={errors.finishing_level?.message}>
            <Select {...register('finishing_level', required)}>
              <option value="">Pilih finishing</option>
              {options.finishing_levels.map((value) => <option key={value} value={value}>{value}</option>)}
            </Select>
          </Field>
          <Field label="Perakitan oleh toko" required>
            <Select {...register('assembly_service_requested')}>
              <option value="false">Tidak</option>
              <option value="true">Ya</option>
            </Select>
          </Field>
          <Field label="Jumlah panel" required error={errors.panel_count?.message} hint={`Perkiraan jumlah papan yang dipotong. Data latih: ${panelRange.min}–${panelRange.max}.`}>
            <Input inputMode="numeric" {...register('panel_count', integerRule(panelLimit, 'Jumlah panel'))} />
          </Field>
          <Field label="Revisi desain" required error={errors.design_revision?.message} hint={`Data latih: ${revisionRange.min}–${revisionRange.max} kali.`}>
            <Input inputMode="numeric" {...register('design_revision', integerRule(revisionLimit, 'Revisi desain'))} />
          </Field>
        </div>
        <FormActions onCancel={onClose} pending={save.isPending} label="Hitung estimasi" pendingLabel="Menghitung…" />
      </form>
    </Dialog>
  );
}

/**
 * Estimasi kompleksitas satu barang (eksperimen, hanya informasi).
 * Tidak mengubah status produksi, jadwal, maupun spesifikasi barang.
 */
export function ComplexityPanel({ item, order, canEdit }) {
  const [open, setOpen] = useState(false);
  const optionsQuery = useComplexityOptions();
  const prediction = item.ml_prediction;
  const ready = hasDimensions(item) && Boolean(order.target_delivery_date);

  return (
    <section aria-label={`Estimasi kompleksitas ${item.product_name}`} className="rounded-[10px] border border-border p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="flex items-center gap-1.5 text-sm font-bold"><Gauge aria-hidden="true" size={16} /> Estimasi kompleksitas</h4>
        {canEdit && (
          <Button size="sm" variant="secondary" disabled={!ready || !optionsQuery.data} onClick={() => setOpen(true)}>
            {prediction ? 'Hitung ulang' : 'Hitung estimasi'}
          </Button>
        )}
      </div>
      <div className="mt-2">
        {prediction ? <PredictionResult prediction={prediction} /> : <p className="text-xs text-muted">Belum dihitung. {EXPERIMENT_NOTE}</p>}
        {canEdit && !hasDimensions(item) && <p className="mt-2 text-xs text-warning-text">Lengkapi dulu ukuran barang (panjang, lebar, tinggi) lewat "Ubah spesifikasi".</p>}
        {optionsQuery.isError && <p className="mt-2 text-xs text-danger-text">Daftar pilihan estimasi tidak dapat dimuat.</p>}
      </div>
      {open && optionsQuery.data && <ComplexityDialog item={item} options={optionsQuery.data} onClose={() => setOpen(false)} />}
    </section>
  );
}
