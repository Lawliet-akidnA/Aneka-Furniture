# API Contract — Aneka Furniture

## Informasi umum

- Base URL lokal: `http://localhost:3000/api/v1`
- Request JSON memakai `Content-Type: application/json`.
- Response standar JSON, kecuali endpoint file foto.
- Semua ID PostgreSQL `BIGINT` dikirim sebagai string.
- Seluruh endpoint bisnis memerlukan sesi Admin melalui cookie `admin_session`.
- Browser wajib menyertakan credential/cookie (`credentials: include`).
- CORS menggunakan origin yang ditetapkan melalui `CORS_ORIGINS`.

## Dokumen kontrak per modul

| Modul | Dokumen | Endpoint utama |
|---|---|---|
| Health | Dijelaskan di dokumen ini | `/health`, `/health/database` |
| Authentication | [API-CONTRACT-AUTH.md](./API-CONTRACT-AUTH.md) | `/auth/login`, `/auth/me`, `/auth/logout` |
| Customers | [API-CONTRACT-CUSTOMERS.md](./API-CONTRACT-CUSTOMERS.md) | `/customers` |
| Orders | [API-CONTRACT-ORDERS.md](./API-CONTRACT-ORDERS.md) | `/orders` |
| Order Items | [API-CONTRACT-ORDER-ITEMS.md](./API-CONTRACT-ORDER-ITEMS.md) | `/orders/:orderId/items`, `/order-items/:id` |
| Deliveries | [API-CONTRACT-DELIVERIES.md](./API-CONTRACT-DELIVERIES.md) | `/deliveries`, `/orders/:orderId/completion` |
| Dashboard | [API-CONTRACT-DASHBOARD.md](./API-CONTRACT-DASHBOARD.md) | `/dashboard/summary` |

## Format response JSON

Berhasil:

```json
{
  "success": true,
  "message": "Operasi berhasil.",
  "data": {}
}
```

Gagal:

```json
{
  "success": false,
  "message": "Permintaan tidak dapat diproses.",
  "data": null
}
```

Pada mode development, response error 4xx dapat menyertakan properti `details`.

## Health check

| Method | Endpoint | Authentication | Keterangan |
|---|---|---|---|
| GET | `/health` | Public | Memastikan proses API berjalan |
| GET | `/health/database` | Public | Memastikan PostgreSQL dapat diakses |

`GET /health` mengembalikan HTTP 200 ketika proses API berjalan. `GET /health/database` mengembalikan HTTP 200 ketika koneksi DB berhasil atau HTTP 503 ketika database belum tersedia.

## Kode status umum

| HTTP | Makna dalam API ini |
|---|---|
| 200 | Pembacaan atau pembaruan berhasil |
| 201 | Resource berhasil dibuat |
| 400 | Payload, ID, format, atau parameter tidak valid |
| 401 | Sesi Admin tidak ada, tidak valid, atau login gagal |
| 403 | Origin tidak diizinkan oleh CORS |
| 404 | Resource tidak ditemukan |
| 405 | Operasi tidak diizinkan, termasuk DELETE pelanggan |
| 409 | Konflik data/aturan bisnis |
| 413 | File foto melebihi batas ukuran |
| 415 | Format atau isi file tidak didukung |
| 422 | Permintaan valid secara bentuk tetapi melanggar aturan bisnis |
| 500 | Kesalahan internal server |
| 503 | Database tidak tersedia |

## Catatan integrasi browser

1. Panggil `GET /auth/me` saat aplikasi frontend dimuat untuk memulihkan status login.
2. Gunakan `credentials: 'include'` pada seluruh request API.
3. Jangan membaca atau menyimpan token sesi dari JavaScript. Cookie bersifat HttpOnly.
4. Untuk upload foto, kirim `FormData` dengan field file bernama `image`; jangan menetapkan `Content-Type` sendiri agar browser menambahkan multipart boundary.
5. URL foto internal berbentuk `/api/v1/order-items/{id}/reference-image`. Frontend perlu menggabungkannya dengan origin API; request foto tetap memerlukan cookie sesi Admin.

## Status validasi dokumen

Dokumen ini menjelaskan kontrak berdasarkan route, controller, service, repository, dan migration pada source saat disusun. Pengujian integrasi seluruh endpoint tetap dijadwalkan pada tahap akhir proyek; dokumentasi ini bukan bukti bahwa setiap alur sudah lulus pengujian runtime.
