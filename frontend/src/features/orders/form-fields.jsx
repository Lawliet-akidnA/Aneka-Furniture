import { Field, Input, Select, Textarea } from '@/components/ui/field.jsx';

export function OrderFields({ register, errors, customers }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Pelanggan" required error={errors.customer_id?.message} className="sm:col-span-2">
        <Select {...register('customer_id')}>
          <option value="">Pilih pelanggan</option>
          {customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.customer_name} — {customer.phone}</option>)}
        </Select>
      </Field>
      <Field label="Tanggal pesanan" required error={errors.order_date?.message}><Input type="date" {...register('order_date')} /></Field>
      <Field label="Target pengiriman" required error={errors.target_delivery_date?.message}><Input type="date" {...register('target_delivery_date')} /></Field>
      <Field label="Uang muka / DP (Rp)" error={errors.dp_amount?.message}><Input inputMode="decimal" placeholder="0" {...register('dp_amount')} /></Field>
      <Field label="Catatan pesanan" className="sm:col-span-2"><Textarea {...register('notes')} /></Field>
    </div>
  );
}

export function ItemFields({ register, errors = {}, prefix = '', disabled }) {
  const field = (name) => ({ disabled, ...register(`${prefix}${name}`) });
  return (
    <div className="grid gap-4 sm:grid-cols-6">
      <Field label="Nama produk" required error={errors.product_name?.message} className="sm:col-span-4"><Input {...field('product_name')} /></Field>
      <Field label="Jumlah" required error={errors.quantity?.message} className="sm:col-span-2"><Input inputMode="numeric" {...field('quantity')} /></Field>
      <Field label="Panjang (cm)" error={errors.length_cm?.message} className="sm:col-span-2"><Input inputMode="decimal" {...field('length_cm')} /></Field>
      <Field label="Lebar (cm)" error={errors.width_cm?.message} className="sm:col-span-2"><Input inputMode="decimal" {...field('width_cm')} /></Field>
      <Field label="Tinggi (cm)" error={errors.height_cm?.message} className="sm:col-span-2"><Input inputMode="decimal" {...field('height_cm')} /></Field>
      <Field label="Deskripsi produk" className="sm:col-span-3"><Textarea {...field('product_description')} /></Field>
      <Field label="Bahan dan finishing" className="sm:col-span-3"><Textarea {...field('material_description')} /></Field>
      <Field label="Catatan referensi" className="sm:col-span-6"><Textarea {...field('reference_notes')} /></Field>
    </div>
  );
}
