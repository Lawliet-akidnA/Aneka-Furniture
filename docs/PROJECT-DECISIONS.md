# Keputusan Proyek — Aneka Furniture

Dokumen ini adalah sumber keputusan teknis dan bisnis untuk MVP. Isinya telah diselaraskan dengan source backend yang ada dan keputusan frontend yang dikunci sebelum implementasi UI.

## 1. Tujuan dan ruang lingkup MVP

Aplikasi merupakan Sistem Informasi Manajemen Pesanan dan Monitoring Pengiriman Aneka Furniture untuk penggunaan internal Admin Toko.

Tiga fitur inti:

1. Pencatatan Pesanan Custom Digital.
2. Dashboard Monitoring Status Produksi.
3. Manajemen Jadwal dan Status Pengiriman.

MVP hanya memiliki satu jenis pengguna aplikasi, yaitu Admin Toko. Pelanggan dan pihak produksi/pengiriman tidak memiliki dashboard atau akun terpisah.

## 2. Stack inti

| Lapisan | Teknologi |
|---|---|
| Frontend | React 19 + Vite 8 + JavaScript |
| Routing frontend | React Router 7 |
| Styling | Tailwind CSS 4 dengan plugin Vite |
| UI primitives/components | shadcn/ui berbasis Radix UI |
| Icon | Lucide React |
| Server state | TanStack Query |
| Form | React Hook Form + Zod |
| Backend | Node.js 22.12+ + Express 5 + JavaScript ESM |
| Database | PostgreSQL + `pg` |
| Upload multipart | Multer 2.5.0 |
| API | REST, prefix `/api/v1` |
| Autentikasi | Sesi server-side + HttpOnly cookie |

React berkomunikasi dengan API backend; frontend tidak mengakses PostgreSQL secara langsung. Penggunaan React Router bersifat SPA/client-side routing. Tidak menggunakan Next.js atau framework SSR.

## 3. Pengguna dan autentikasi Admin

Autentikasi Admin sudah diimplementasikan, bukan lagi keputusan terbuka.

- Tabel akun: `admins`.
- Tabel sesi: `admin_sessions`.
- Akun dibuat melalui script administrasi `npm run admin:create`; tidak ada registrasi publik.
- Password disimpan dalam bentuk hash menggunakan utilitas password proyek.
- Token sesi dibuat acak; database hanya menyimpan hash SHA-256 token.
- Cookie: `admin_session`, `HttpOnly`, `SameSite=Strict`, `Path=/api/v1`, dan `Secure` pada production.
- Durasi sesi saat ini 8 jam.
- Seluruh endpoint bisnis setelah middleware autentikasi global memerlukan sesi Admin.
- Endpoint `GET /api/v1/health` dan `POST /api/v1/auth/login` bersifat publik.

Tidak ada tabel `users` pada model data saat ini.

## 4. Model data

Tabel bisnis:

- `customers`
- `orders`
- `order_items`
- `deliveries`

Tabel autentikasi:

- `admins`
- `admin_sessions`

Relasi dan aturan:

- Satu pelanggan dapat memiliki banyak pesanan.
- Satu pesanan wajib memiliki minimal satu `order_item` pada saat dibuat.
- Satu pesanan maksimal memiliki satu data `delivery` (`deliveries.order_id` unique).
- Status produksi berada pada masing-masing `order_items`.
- Status pengiriman berada pada `deliveries`.
- Tidak ada tabel riwayat perubahan status pada MVP.
- `customers.address` bersifat opsional dan merupakan alamat pelanggan umum.
- `deliveries.delivery_address` wajib diisi dan menjadi alamat tujuan untuk pengiriman pesanan tertentu.

## 5. Aturan status produksi

Nilai status per produk:

- `NEW`
- `IN_PRODUCTION`
- `READY_TO_SHIP`

Transisi yang diizinkan:

- `NEW` → `IN_PRODUCTION`
- `IN_PRODUCTION` → `READY_TO_SHIP`
- Status yang sama dapat dipertahankan.
- Status tidak boleh mundur atau melompati tahap.

Agregasi status seluruh pesanan:

- Semua produk `NEW` → `NEW` / Pesanan Baru.
- Semua produk `READY_TO_SHIP` → `READY_TO_SHIP` / Siap Kirim.
- Kombinasi status lainnya → `IN_PROGRESS` / Dalam Proses Produksi.
- Belum ada produk → status agregat `null`, label Belum Ada Produk.

Spesifikasi produk dikunci setelah produksi dimulai. Produk baru tidak dapat ditambahkan setelah produksi pada salah satu produk dalam pesanan dimulai.

## 6. Aturan pengiriman dan penyelesaian pesanan

Status pengiriman:

- `READY_TO_SHIP`
- `IN_TRANSIT`
- `DELIVERED`

Aturan:

- Jadwal pengiriman hanya dibuat ketika pesanan memiliki produk dan seluruh produk berstatus `READY_TO_SHIP`.
- Satu pesanan maksimal memiliki satu data pengiriman.
- Transisi hanya `READY_TO_SHIP` → `IN_TRANSIT` → `DELIVERED`; status sama boleh dipertahankan.
- Tanggal dan alamat pengiriman dapat diubah hanya selama status tetap `READY_TO_SHIP`.
- Perubahan ke `DELIVERED` mengisi `delivered_at`.
- Admin harus menjalankan konfirmasi penyelesaian pesanan secara terpisah; aksi ini mengisi `orders.completed_at` dan hanya dapat dilakukan setelah delivery `DELIVERED`.

## 7. Penyimpanan foto referensi produk

**Keputusan MVP: penyimpanan lokal pada filesystem backend.**

Implementasi:

- Direktori fisik: `backend/uploads/reference-images/`.
- Maksimal satu foto untuk setiap `order_item`.
- Format yang diperbolehkan: JPEG, PNG, WebP.
- Ukuran maksimal: 5 MB per file.
- Server memeriksa signature byte file, bukan hanya MIME dari browser.
- Nama file fisik dibuat acak oleh server (UUID); nama asli hanya disimpan sebagai metadata.
- Database menyimpan `reference_image_url`, `reference_image_name`, dan `reference_image_storage_key`.
- `reference_image_storage_key` ditambahkan melalui migration baru setelah lima migration yang sudah ada.
- Foto tidak dipublikasikan sebagai static directory. Upload, baca, dan hapus foto menggunakan endpoint API yang dilindungi sesi Admin.
- Mengganti foto membersihkan file sebelumnya setelah perubahan database berhasil.
- Menghapus foto tidak menghapus produk. Menghapus produk juga membersihkan file fotonya setelah penghapusan database berhasil.
- Foto hanya dapat diunggah, diganti, atau dihapus ketika status produksi produk masih `NEW` dan pesanan belum selesai.

### Batasan deployment

Filesystem lokal adalah pilihan untuk pengembangan dan deployment satu server dengan persistent volume. Penyimpanan lokal yang bersifat ephemeral atau beberapa instance backend tidak cocok tanpa volume bersama. Sebelum deployment ke hosting seperti itu, pindahkan file ke object storage (misalnya S3-compatible) dan pertahankan API upload agar frontend tidak perlu berubah. Penyedia object storage belum dipilih karena belum dibutuhkan pada tahap lokal.

## 8. Keputusan frontend

Keputusan teknis frontend telah dikunci sebagai berikut:

- Framework: React 19 + Vite 8 + JavaScript ESM.
- Routing: React Router 7 (`react-router`) untuk SPA dan protected routes.
- Styling: Tailwind CSS 4 melalui plugin `@tailwindcss/vite`.
- Komponen: shadcn/ui yang dikelola di repository, dengan Radix UI sebagai primitives aksesibel.
- Icon: Lucide React.
- Server state/cache: TanStack Query.
- Form: React Hook Form + Zod; gunakan `@hookform/resolvers` untuk integrasi schema.
- Auth state: React Context untuk status sesi Admin dan proses bootstrap; jangan menyimpan token sesi pada `localStorage` atau `sessionStorage`.
- API service: `fetch` terpusat melalui `src/services/api.js`, selalu mengirim `credentials: 'include'`. Untuk `FormData`, jangan menetapkan header `Content-Type` secara manual.
- Struktur source: feature-based dengan folder `app`, `components`, `features`, `layouts`, `lib`, `services`, dan `hooks`.

### Visual design system

| Elemen | Keputusan |
|---|---|
| Arah visual | Admin dashboard modern, rapi, hangat, dan berorientasi pada pekerjaan operasional |
| Background utama | Ivory `#F4F3EF` |
| Surface/kartu | Putih `#FFFFFF` |
| Primary/forest green | `#354B3E` |
| Primary hover/deep green | `#26372E` |
| Aksen wood | `#85704F` |
| Teks utama | `#252B27` |
| Teks sekunder | `#69716B` |
| Border | `#E7E4DC` |
| Font isi | DM Sans dengan fallback system sans-serif |
| Font heading | Manrope dengan fallback system sans-serif |
| Radius kartu | 16 px |
| Radius input/tombol | 10 px |
| Unit spacing | Kelipatan 4 px |

Warna status harus konsisten dan tidak hanya dibedakan berdasarkan warna: `NEW` menggunakan gaya netral, `IN_PRODUCTION`/`IN_PROGRESS` menggunakan amber, `READY_TO_SHIP` menggunakan hijau, `IN_TRANSIT` menggunakan biru, dan `DELIVERED` menggunakan hijau. Setiap status tetap menampilkan label teks.

Layout desktop menggunakan sidebar sekitar 248 px, topbar sekitar 72 px, dan area konten dengan padding 24–32 px. Navigasi mobile berubah menjadi drawer. Data operasional disajikan sebagai tabel pada layar lebar dan card/list pada layar sempit. Setiap halaman wajib memiliki loading, empty, error, dan success state yang jelas.

Rincian token, tipografi, komponen, responsivitas, dan aksesibilitas ditetapkan dalam `frontend/DESIGN-SYSTEM.md`.

Frontend MVP sudah diimplementasikan mengikuti keputusan ini. Status terkini ada di `IMPLEMENTATION-STATUS.md`.

## 9. Integrasi Generative AI

Integrasi AI belum diimplementasikan karena kontrak API dari AI Engineer belum tersedia. Kebutuhan yang direncanakan:

- Ekstraksi teks spesifikasi pesanan.
- Ringkasan produk.
- Penyusunan draf pesan konfirmasi pelanggan.

Fitur inti pencatatan pesanan, produksi, dan pengiriman harus tetap berfungsi ketika layanan AI tidak tersedia. Detail Base URL, autentikasi, endpoint, request/response, timeout, dan batasan akan ditambahkan setelah kontrak resmi tersedia.

## 10. Keputusan penghapusan data

### Produk pesanan

Penghapusan produk hanya diperbolehkan jika:

- Status produksi masih `NEW`.
- Pesanan belum selesai.
- Pesanan tetap memiliki minimal satu produk setelah produk dihapus.

Pemeriksaan akhir dilakukan di dalam transaksi database. File foto lokal milik produk ikut dibersihkan setelah row berhasil dihapus.

### Pelanggan

DELETE pelanggan belum disetujui. Endpoint `DELETE /api/v1/customers/:id` tetap mengembalikan HTTP 405 dan tidak menghapus record.

## 11. Batasan MVP

Fitur berikut tidak termasuk tanpa persetujuan perubahan scope:

- Payment gateway/pembayaran online.
- Integrasi WhatsApp API.
- Notifikasi otomatis.
- Penjadwalan pengiriman otomatis.
- Inventaris bahan baku/stok.
- Pelacakan kendaraan real-time.
- Dashboard pelanggan atau tukang.
- Aplikasi mobile native.
- Akuntansi/keuangan lengkap.
- Riwayat perubahan status.
- Pengiriman bertahap untuk satu pesanan.

## 12. Hal yang masih menunggu keputusan/ketergantungan

- Kontrak API AI Engineer untuk integrasi GenAI.
- Pilihan hosting backend dan database.
- Object storage untuk tahap deployment jika filesystem lokal tidak memiliki persistent volume atau aplikasi diskalakan ke beberapa instance.
- Pengujian integrasi dan end-to-end seluruh endpoint, yang sengaja dijadwalkan pada tahap akhir sesuai urutan kerja tim.

## 13. Catatan dataset

Dataset Kaggle bersifat sintetis dan berfokus pada penjualan furnitur jadi. Dataset tersebut digunakan untuk eksperimen Data Science/ML, bukan data operasional asli Aneka Furniture atau sumber transaksi aplikasi.
