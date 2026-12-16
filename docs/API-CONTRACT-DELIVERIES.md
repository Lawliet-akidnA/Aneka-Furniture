# Deliveries API Contract

Semua endpoint `/deliveries` dan konfirmasi pesanan selesai memerlukan sesi Admin.

## Endpoint

| Method | Path | Success | Fungsi |
|---|---|---:|---|
| GET | `/deliveries` | 200 | Mengambil semua jadwal pengiriman |
| POST | `/deliveries` | 201 | Membuat jadwal pengiriman |
| GET | `/deliveries/:id` | 200 | Detail pengiriman |
| PUT | `/deliveries/:id` | 200 | Memperbarui jadwal/alamat/status/catatan |
| PUT | `/orders/:orderId/completion` | 200 | Konfirmasi pesanan selesai setelah delivered |

## Membuat jadwal — POST `/deliveries`

```json
{
  "order_id": "15",
  "scheduled_date": "2026-12-20",
  "delivery_address": "Jl. Contoh No. 10, Jakarta Selatan",
  "delivery_notes": "Hubungi pelanggan sebelum tiba"
}
```

| Field | Type | Ketentuan |
|---|---|---|
| `order_id` | string/number aman | Wajib, ID pesanan yang sudah ada |
| `scheduled_date` | string | Wajib, `YYYY-MM-DD` |
| `delivery_address` | string | Wajib dan tidak boleh kosong |
| `delivery_notes` | string/null | Opsional |

Status awal selalu `READY_TO_SHIP`, ditetapkan oleh server. Jadwal hanya dapat dibuat ketika pesanan memiliki minimal satu produk, seluruh produk `READY_TO_SHIP`, pesanan belum selesai, dan belum memiliki jadwal pengiriman.

## Memperbarui jadwal — PUT `/deliveries/:id`

Request wajib memuat seluruh field berikut:

```json
{
  "scheduled_date": "2026-12-21",
  "delivery_address": "Jl. Contoh No. 12, Jakarta Selatan",
  "delivery_status": "IN_TRANSIT",
  "delivery_notes": "Barang sedang dikirim"
}
```

Transisi status:

- `READY_TO_SHIP` → `IN_TRANSIT`
- `IN_TRANSIT` → `DELIVERED`
- Status sama dapat dipertahankan.
- Status tidak boleh mundur atau melompati tahapan.

Tanggal dan alamat hanya boleh berubah selama status tetap `READY_TO_SHIP`. Setelah pengiriman memasuki/akan memasuki `IN_TRANSIT` atau `DELIVERED`, keduanya terkunci. Ketika status berubah menjadi `DELIVERED`, server mengisi `delivered_at`.

## Konfirmasi penyelesaian pesanan

`PUT /orders/:orderId/completion` tidak membutuhkan request body. Hanya berhasil jika data pengiriman pesanan sudah berstatus `DELIVERED`; server mengisi `orders.completed_at`. Status `DELIVERED` dan konfirmasi selesai adalah dua langkah berbeda.

## Response

Objek pengiriman memuat `id`, `order_id`, `order_code`, `customer_id`, `customer_name`, `phone`, `scheduled_date`, `delivery_address`, `delivery_status`, `delivery_notes`, `delivered_at`, `created_at`, `updated_at`, `completed_at`. Detail juga memuat `customer_address` dan `target_delivery_date`.

## Error penting

- 404: pesanan/pengiriman tidak ditemukan.
- 409: pesanan sudah memiliki jadwal atau tanggal/alamat telah terkunci.
- 422: belum semua produk siap kirim, pesanan selesai, atau transisi status tidak valid.
