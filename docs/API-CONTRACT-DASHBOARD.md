
# Dashboard API Contract

## 1. Informasi Endpoint

| Properti | Nilai |
|---|---|
| Endpoint | GET /api/v1/dashboard/summary |
| Authentication | Admin session required |
| Content-Type | application/json |
| Response | application/json |
| Cache | no-store |

Endpoint hanya dapat diakses oleh Admin yang memiliki sesi login aktif.

## 2. Format Response

Seluruh response mengikuti format umum:

```json
{
  "success": true,
  "message": "Data Dashboard berhasil diambil.",
  "data": {}
}
```

## 3. Struktur Data Utama

| Property | Type | Description |
|---|---|---|
| generated_at | string | Waktu pembuatan response dalam ISO 8601 UTC |
| statistics | object | Ringkasan statistik pesanan |
| production_summary | object | Ringkasan statistik produksi |
| recent_orders | array | Lima pesanan terbaru |
| production_orders | array | Sepuluh pesanan aktif |
| production_items | array | Sepuluh produk monitoring produksi |
| upcoming_deliveries | array | Lima jadwal pengiriman mendatang |
| overdue_deliveries | array | Lima pengiriman terlambat |
| pending_completion_orders | array | Pesanan menunggu konfirmasi selesai |

## 4. Statistics

| Property | Type | Description |
|---|---|---|
| total_orders | number | Seluruh pesanan |
| new_orders | number | Pesanan baru |
| in_progress_orders | number | Pesanan dalam proses produksi |
| ready_to_ship_orders | number | Pesanan siap dikirim |
| in_transit_deliveries | number | Pengiriman dalam perjalanan |
| completed_orders | number | Pesanan sudah dikonfirmasi selesai |
| delivered_pending_confirmation | number | Pengiriman sudah sampai tetapi belum dikonfirmasi selesai |
| orders_without_items | number | Pesanan belum memiliki produk |
| overdue_deliveries | number | Jadwal pengiriman yang terlambat |

## 5. Production Summary

| Property | Type | Description |
|---|---|---|
| total_items | number | Jumlah baris produk aktif |
| total_units | number | Jumlah unit furniture aktif |
| new_items | number | Jumlah produk berstatus NEW |
| new_units | number | Jumlah unit berstatus NEW |
| in_production_items | number | Jumlah produk IN_PRODUCTION |
| in_production_units | number | Jumlah unit IN_PRODUCTION |
| ready_to_ship_items | number | Jumlah produk READY_TO_SHIP |
| ready_to_ship_units | number | Jumlah unit READY_TO_SHIP |

Perbedaan:
- items menghitung jumlah baris produk.
- units menghitung total quantity.

Produk dari pesanan yang sudah DELIVERED atau completed tidak dihitung sebagai produksi aktif.

## 6. Recent Orders

Jumlah maksimal: 5 data.

| Property | Type | Description |
|---|---|---|
| id | string | ID pesanan |
| order_code | string | Kode pesanan |
| customer_id | string | ID pelanggan |
| customer_name | string | Nama pelanggan |
| order_date | string | Tanggal pesanan YYYY-MM-DD |
| target_delivery_date | string | Target pengiriman YYYY-MM-DD |
| created_at | string | Waktu pembuatan ISO 8601 UTC |
| completed_at | string/null | Waktu penyelesaian |
| item_count | number | Jumlah baris produk |
| total_quantity | number | Jumlah unit produk |
| overall_production_status | string/null | Status produksi agregat |
| overall_production_status_label | string | Label status produksi |
| order_status | string | Status administrasi pesanan |
| delivery_status | string/null | Status pengiriman |
| scheduled_date | string/null | Tanggal jadwal pengiriman |

Nilai overall_production_status:
- NEW
- IN_PROGRESS
- READY_TO_SHIP
- null jika belum memiliki produk.

Nilai order_status:
- NEW
- IN_PROGRESS
- READY_TO_SHIP
- NO_ITEMS
- COMPLETED

## 7. Production Orders

Jumlah maksimal: 10 data.

Mencakup:
- order_id
- order_code
- customer_name
- order_date
- target_delivery_date
- item_count
- total_quantity
- new_item_count
- new_item_quantity
- in_production_item_count
- in_production_item_quantity
- ready_to_ship_item_count
- ready_to_ship_item_quantity
- overall_production_status
- last_production_update

Data hanya mencakup pesanan aktif yang belum DELIVERED dan belum selesai secara administrasi.

## 8. Production Items

Jumlah maksimal: 10 data.

Mencakup:
- item_id
- order_id
- order_code
- customer_name
- product_name
- quantity
- length_cm
- width_cm
- height_cm
- production_status
- production_status_label
- production_notes
- production_started_at
- production_completed_at
- updated_at

Data diurutkan berdasarkan updated_at terbaru.

## 9. Upcoming Deliveries

Jumlah maksimal: 5 data.

Mencakup:
- id
- order_id
- order_code
- customer_name
- scheduled_date
- delivery_address
- delivery_status
- delivery_status_label
- days_until_scheduled

Hanya pengiriman READY_TO_SHIP dan IN_TRANSIT dengan scheduled_date hari ini atau setelah hari ini.

## 10. Overdue Deliveries

Jumlah maksimal: 5 data.

Mencakup:
- id
- order_id
- order_code
- customer_name
- scheduled_date
- delivery_address
- delivery_status
- delivery_status_label
- overdue_days

Pengiriman dianggap terlambat ketika:
scheduled_date < CURRENT_DATE

dan delivery_status masih:
- READY_TO_SHIP
- IN_TRANSIT

## 11. Pending Completion Orders

Jumlah maksimal: 5 data.

Mencakup:
- order_id
- order_code
- customer_name
- delivery_id
- scheduled_date
- delivered_at
- delivery_status

Kondisi:
- delivery_status = DELIVERED
- completed_at IS NULL

## 12. Standar Format Data

### ID
Semua ID dikirim sebagai string untuk menghindari kehilangan presisi BIGINT.

### Integer
Semua jumlah dan kuantitas dikirim sebagai JSON number.

### Business Date
Tanggal bisnis menggunakan format:

YYYY-MM-DD

### Timestamp
Timestamp menggunakan ISO 8601 UTC.

Contoh:

2026-12-04T10:00:00.000Z

### Empty Collection
Daftar kosong harus dikirim sebagai:

[]

Bukan null.

### Nullable Values
Field opsional yang belum memiliki nilai dikirim sebagai null.

## 13. Aturan Keamanan

- Endpoint harus memerlukan sesi Admin aktif.
- Respons tidak boleh disimpan dalam cache.
- Password dan token sesi tidak boleh masuk ke response Dashboard.
- Dashboard hanya menyediakan data monitoring, bukan operasi perubahan data.
