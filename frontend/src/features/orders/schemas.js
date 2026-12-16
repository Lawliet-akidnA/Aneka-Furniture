import { z } from 'zod';

const dimension = z.string().trim().regex(/^(\d{1,8}(\.\d{1,2})?)?$/, 'Angka tidak negatif, maks. 2 desimal.');

export const itemShape = {
  product_name: z.string().trim().min(1, 'Nama produk wajib diisi.').max(150, 'Maksimal 150 karakter.'),
  quantity: z.string().trim()
    .regex(/^[1-9]\d*$/, 'Jumlah minimal 1 (bilangan bulat).')
    .refine((value) => Number(value) <= 2147483647, 'Jumlah terlalu besar.'),
  product_description: z.string(),
  material_description: z.string(),
  length_cm: dimension,
  width_cm: dimension,
  height_cm: dimension,
  reference_notes: z.string(),
};

export const itemSchema = z.object(itemShape);

const requiredDate = z.string().min(1, 'Tanggal wajib diisi.');

export const orderShape = {
  customer_id: z.string().min(1, 'Pilih pelanggan.'),
  order_date: requiredDate,
  target_delivery_date: requiredDate,
  dp_amount: z.string().trim().regex(/^(\d{1,12}(\.\d{1,2})?)?$/, 'Isi angka tanpa titik ribuan, contoh 1500000.'),
  notes: z.string(),
};

export const targetNotBeforeOrder = [
  (values) => values.target_delivery_date >= values.order_date,
  { path: ['target_delivery_date'], message: 'Tidak boleh lebih awal dari tanggal pesanan.' },
];

export const emptyItem = {
  product_name: '', quantity: '1', product_description: '', material_description: '',
  length_cm: '', width_cm: '', height_cm: '', reference_notes: '',
};

export const itemDefaults = (item) =>
  Object.fromEntries(Object.keys(emptyItem).map((key) => [key, item?.[key] == null ? emptyItem[key] : String(item[key])]));

export const itemPayload = (values) => ({
  ...Object.fromEntries(Object.keys(emptyItem).map((key) => [key, values[key] === '' ? null : values[key]])),
  quantity: Number(values.quantity),
});
