# Customers API Contract

Semua endpoint `/customers` memerlukan sesi Admin.

## Endpoint

| Method | Path | Success | Fungsi |
|---|---|---:|---|
| GET | `/customers` | 200 | Mengambil seluruh pelanggan, urut terbaru |
| POST | `/customers` | 201 | Membuat pelanggan |
| GET | `/customers/:id` | 200 | Mengambil detail pelanggan |
| PUT | `/customers/:id` | 200 | Memperbarui data pelanggan |
| DELETE | `/customers/:id` | 405 | Dinonaktifkan sementara |

## Request body — POST dan PUT

```json
{
  "customer_name": "Budi Santoso",
  "phone": "081234567890",
  "address": "Jl. Contoh No. 10, Jakarta"
}
```

| Field | Type | Ketentuan |
|---|---|---|
| `customer_name` | string | Wajib, setelah trim tidak boleh kosong, maksimal 150 karakter |
| `phone` | string | Wajib, setelah trim tidak boleh kosong, maksimal 30 karakter |
| `address` | string/null | Opsional; string kosong dinormalisasi menjadi null |

PUT menerima data pelanggan lengkap yang sama, bukan patch parsial. Properti lain di luar whitelist ditolak.

## Response data

Setiap objek pelanggan memuat `id` (string), `customer_name`, `phone`, `address`, `created_at`, dan `updated_at`.

## Aturan dan error

- ID harus bilangan bulat positif.
- ID tidak ditemukan menghasilkan HTTP 404.
- Payload tidak valid atau memiliki properti tak dikenal menghasilkan HTTP 400.
- DELETE belum diaktifkan dan menghasilkan HTTP 405 dengan header `Allow: GET, PUT`.
