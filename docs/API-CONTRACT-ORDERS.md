# Orders API Contract

Semua endpoint `/orders` memerlukan sesi Admin.

## Endpoint

| Method | Path | Success | Fungsi |
|---|---|---:|---|
| GET | `/orders` | 200 | Mengambil seluruh pesanan beserta ringkasan pelanggan dan produksi |
| POST | `/orders` | 201 | Membuat pesanan beserta minimal satu produk |
| GET | `/orders/:id` | 200 | Detail pesanan beserta seluruh produk |
| PUT | `/orders/:id` | 200 | Memperbarui informasi utama pesanan |
| PUT | `/orders/:orderId/completion` | 200 | Konfirmasi pesanan selesai setelah pengiriman DELIVERED |

## Membuat pesanan — POST `/orders`

```json
{
  "customer_id": "1",
  "order_date": "2026-12-04",
  "target_delivery_date": "2026-12-20",
  "dp_amount": "1500000.00",
  "notes": "Finishing warna natural",
  "items": [
    {
      "product_name": "Meja kerja custom",
      "product_description": "Meja kerja dengan dua laci",
      "material_description": "Kayu jati",
      "length_cm": 120,
      "width_cm": 60,
      "height_cm": 75,
      "quantity": 1,
      "reference_notes": "Sudut dibuat sedikit membulat"
    }
  ]
}
```

Field pesanan:

| Field | Type | Ketentuan |
|---|---|---|
| `customer_id` | string/number aman | Wajib, harus menunjuk pelanggan yang ada |
| `order_date` | string | Wajib, format `YYYY-MM-DD` |
| `target_delivery_date` | string | Wajib, format `YYYY-MM-DD`, tidak boleh lebih awal dari `order_date` |
| `dp_amount` | string/number | Opsional, default `0`, nonnegatif, maksimal 2 angka desimal |
| `notes` | string/null | Opsional |
| `items` | array | Wajib minimal 1 produk |

Setiap item wajib memiliki `product_name` (maksimal 150 karakter) dan `quantity` (integer minimal 1). Field opsional: `product_description`, `material_description`, `length_cm`, `width_cm`, `height_cm`, `reference_image_url`, `reference_image_name`, `reference_notes`. Foto dapat diunggah setelah item tercipta melalui API Order Items.

`order_code` dibuat otomatis dengan format `ORD-YYYYMMDD-XXXXXXXXXXXX`. Status produksi setiap item baru dimulai dari `NEW`.

## Memperbarui pesanan — PUT `/orders/:id`

Request body menggunakan field utama yang sama dengan pesanan tanpa `items`: `customer_id`, `order_date`, `target_delivery_date`, `dp_amount`, `notes`. Detail produk hanya dapat diubah melalui endpoint Order Items. Pesanan tidak dapat diperbarui setelah memiliki jadwal pengiriman atau sudah selesai.

## Response

Objek pesanan menampilkan data utama pesanan dan pelanggan, termasuk `id`, `order_code`, `customer_id`, `customer_name`, `phone`, `customer_address` pada detail, `order_date`, `target_delivery_date`, `dp_amount`, `notes`, `completed_at`, `created_at`, `updated_at`, `item_count`, `new_item_count`, `in_production_item_count`, `ready_to_ship_item_count`, `overall_production_status`, dan `overall_production_status_label`. Detail juga memuat array `items`.

Semua ID dikirim sebagai string. Dimensi dan nilai nominal decimal dapat dikirim/dikembalikan sebagai string untuk menjaga presisi.

## Status agregat produksi pesanan

- Semua item `NEW` → `NEW` / Pesanan Baru.
- Semua item `READY_TO_SHIP` → `READY_TO_SHIP` / Siap Kirim.
- Kombinasi status lainnya → `IN_PROGRESS` / Dalam Proses Produksi.
- Belum memiliki item → status agregat `null`, label `Belum Ada Produk`.

## Konfirmasi selesai

`PUT /orders/:orderId/completion` tidak membutuhkan body. Hanya dapat berhasil ketika pesanan memiliki data pengiriman dengan status `DELIVERED`. Aksi ini mengisi `orders.completed_at`.

## Kode error penting

- 400: ID, tanggal, nilai nominal, atau payload tidak valid.
- 404: pelanggan atau pesanan tidak ditemukan.
- 409: konflik kode pesanan atau pesanan sudah memiliki jadwal pengiriman.
- 422: pelanggaran aturan status atau pesanan sudah selesai.
