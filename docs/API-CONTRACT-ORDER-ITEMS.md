# Order Items API Contract

Semua endpoint Order Items memerlukan sesi Admin.

## Endpoint

| Method | Path | Success | Fungsi |
|---|---|---:|---|
| GET | `/orders/:orderId/items` | 200 | Daftar produk dalam pesanan |
| POST | `/orders/:orderId/items` | 201 | Menambahkan produk ke pesanan |
| GET | `/order-items/:id` | 200 | Detail satu produk |
| PUT | `/order-items/:id` | 200 | Memperbarui field produk/status yang dikirim |
| DELETE | `/order-items/:id` | 200 | Menghapus produk sesuai aturan bisnis |
| POST | `/order-items/:id/reference-image` | 200 | Upload/mengganti satu foto referensi |
| GET | `/order-items/:id/reference-image` | 200 | Mengambil file foto referensi |
| DELETE | `/order-items/:id/reference-image` | 200 | Menghapus foto tanpa menghapus produk |

## Membuat produk — POST `/orders/:orderId/items`

```json
{
  "product_name": "Lemari pakaian custom",
  "product_description": "Lemari dua pintu",
  "material_description": "Multipleks dan finishing HPL",
  "length_cm": 180,
  "width_cm": 60,
  "height_cm": 200,
  "quantity": 1,
  "reference_notes": "Warna oak muda"
}
```

`product_name` wajib (maksimal 150 karakter), `quantity` wajib integer minimal 1. Field teks lainnya opsional. Dimensi opsional, tidak negatif, maksimal dua angka desimal. Produk baru selalu dibuat dengan status `NEW`; status awal tidak dikirim oleh klien.

## Memperbarui produk — PUT `/order-items/:id`

Request menerima satu atau lebih field berikut saja; field yang tidak dikirim mempertahankan nilai saat ini:

`product_name`, `product_description`, `material_description`, `length_cm`, `width_cm`, `height_cm`, `quantity`, `reference_notes`, `production_status`, `production_notes`.

Contoh perubahan status:

```json
{
  "production_status": "IN_PRODUCTION",
  "production_notes": "Pemotongan bahan dimulai"
}
```

Transisi produksi:

- `NEW` → `IN_PRODUCTION`
- `IN_PRODUCTION` → `READY_TO_SHIP`
- Status yang sama boleh dipertahankan.
- Status tidak boleh mundur atau melompati tahapan.

Spesifikasi produk tidak boleh diubah setelah produksi dimulai. Foto referensi tidak dapat diubah melalui PUT produk; gunakan endpoint upload/ganti atau hapus foto agar file dan metadata tetap konsisten. Produk tidak dapat ditambahkan setelah produksi salah satu produk di pesanan dimulai.

## Upload foto referensi

- **Method/path:** `POST /order-items/:id/reference-image`
- **Content-Type:** `multipart/form-data`
- **Field file:** `image`
- **Maksimal file:** 1
- **Batas ukuran:** 5 MB
- **Format:** JPEG (`image/jpeg`), PNG (`image/png`), WebP (`image/webp`)
- Server memeriksa signature konten file; MIME yang dikirim browser tidak menjadi satu-satunya dasar validasi.
- Upload baru menggantikan satu foto sebelumnya. Upload, penggantian, dan penghapusan foto hanya diizinkan selama status produksi produk masih `NEW` dan pesanan belum selesai. Perubahan foto tidak dilakukan melalui PUT produk.
- Penyimpanan fisik berada pada `backend/uploads/reference-images/` dengan nama acak yang dibuat server.
- Nama asli disimpan sebagai metadata; path fisik dan storage key tidak diekspos ke response.
- URL pada `reference_image_url` berbentuk `/api/v1/order-items/{id}/reference-image`.
- Pengambilan foto dilindungi autentikasi Admin dan dikirim sebagai binary response dengan `Content-Type` gambar serta `Cache-Control: private, no-store`.

Contoh JavaScript browser:

```js
const formData = new FormData();
formData.append('image', selectedFile);

await apiRequest(`/order-items/${itemId}/reference-image`, {
  method: 'POST',
  body: formData,
});
```

Jangan set `Content-Type` secara manual pada `FormData`; biarkan browser menambahkan multipart boundary.

## Menghapus foto

`DELETE /order-items/:id/reference-image` mengosongkan URL/nama/storage key foto dan menghapus file lokal setelah perubahan database berhasil. Produk tetap tersimpan.

## Menghapus produk

`DELETE /order-items/:id` hanya diperbolehkan jika status produksi masih `NEW`, pesanan belum selesai, dan pesanan masih memiliki minimal satu produk setelah penghapusan. File foto lokal milik produk ikut dibersihkan setelah penghapusan database berhasil.

## Response produk

Objek produk memuat `id`, `order_id`, `order_code` (pada detail), spesifikasi, `quantity`, `reference_image_url`, `reference_image_name`, `reference_notes`, `production_status`, `production_notes`, `production_started_at`, `production_completed_at`, `created_at`, dan `updated_at`. Storage key internal tidak dikembalikan.

## Error upload foto

- 400: field file tidak ada, field salah, atau multipart tidak valid.
- 401: sesi Admin tidak tersedia/tidak valid.
- 404: produk tidak ditemukan atau foto belum tersedia.
- 413: file melebihi 5 MB.
- 415: MIME atau signature file tidak sesuai dengan JPEG/PNG/WebP.
- 422: foto tidak dapat diubah karena pesanan sudah selesai atau produksi produk sudah dimulai.

## Catatan operasi penyimpanan lokal

Direktori `backend/uploads/reference-images/` tidak disajikan sebagai static/public folder dan perlu dimasukkan ke volume persisten pada server. Jangan menghapus direktori ini ketika deployment/restart. Untuk hosting dengan filesystem sementara atau beberapa instance backend, pindahkan storage provider ke object storage sebelum deployment produksi.
