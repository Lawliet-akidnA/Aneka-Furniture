# Keputusan Proyek — Aneka Furniture

Dokumen ini merupakan sumber keputusan teknis dan bisnis untuk pengembangan MVP Aneka Furniture. Isinya diselaraskan dengan implementasi backend, keputusan frontend, serta konfigurasi deployment yang digunakan.

## 1. Tujuan dan Ruang Lingkup MVP

Aplikasi merupakan Sistem Informasi Manajemen Pesanan dan Monitoring Pengiriman Aneka Furniture untuk penggunaan internal Admin Toko.

Tiga fitur inti:

1. Pencatatan Pesanan Custom Digital.
2. Dashboard Monitoring Status Produksi.
3. Manajemen Jadwal dan Status Pengiriman.

MVP hanya memiliki satu jenis pengguna aplikasi, yaitu Admin Toko. Pelanggan dan pihak produksi/pengiriman tidak memiliki dashboard atau akun terpisah.

Aplikasi juga menyediakan halaman publik berupa profil toko dan informasi progres pesanan.

## 2. Stack Inti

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
| Database | PostgreSQL melalui Neon + `pg` |
| Upload multipart | Multer |
| API | REST, prefix `/api/v1` |
| Autentikasi | Sesi server-side + HttpOnly cookie |
| Hosting frontend | Vercel |
| Hosting backend | Vercel |
| Database hosting | Neon PostgreSQL |
| Version control | GitHub |

React berkomunikasi dengan API backend. Frontend tidak mengakses PostgreSQL secara langsung.

Frontend dan backend dikelola sebagai dua project Vercel terpisah. Frontend menggunakan reverse proxy melalui Vercel Rewrites untuk meneruskan request API ke backend.

Penggunaan React Router bersifat SPA/client-side routing. Tidak menggunakan Next.js atau framework SSR.

## 3. Pengguna dan Autentikasi Admin

Autentikasi Admin sudah diimplementasikan.

- Tabel akun: `admins`.
- Tabel sesi: `admin_sessions`.
- Akun dibuat melalui script administrasi `npm run admin:create`; tidak ada registrasi publik.
- Password disimpan dalam bentuk hash menggunakan utilitas password proyek.
- Token sesi dibuat acak; database hanya menyimpan hash SHA-256 token.
- Cookie menggunakan nama `admin_session` dan atribut `HttpOnly`, `Secure` pada production, serta `Path=/api/v1`.
- Konfigurasi `SameSite` mengikuti pengaturan autentikasi backend yang digunakan.
- Durasi sesi saat ini 8 jam.
- Seluruh endpoint bisnis setelah middleware autentikasi global memerlukan sesi Admin.
- Endpoint `GET /api/v1/health` dan `POST /api/v1/auth/login` bersifat publik.

Token sesi tidak disimpan pada `localStorage` atau `sessionStorage`.

Tidak ada tabel `users` pada model data saat ini.

## 4. Model Data

Tabel bisnis:

- `customers`
- `orders`
- `order_items`
- `deliveries`
- `products`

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

Struktur tabel dan relasi mengikuti migration database yang diterapkan pada PostgreSQL Neon.

## 5. Aturan Status Produksi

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

## 6. Aturan Pengiriman dan Penyelesaian Pesanan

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
- Daftar pengiriman menyertakan informasi `completed_at` sesuai implementasi backend.
- Admin harus menjalankan konfirmasi penyelesaian pesanan secara terpisah. Aksi ini mengisi `orders.completed_at` dan hanya dapat dilakukan setelah delivery berstatus `DELIVERED`.

## 7. Penyimpanan Foto Referensi Produk

Keputusan awal MVP menggunakan penyimpanan lokal pada filesystem backend untuk pengembangan.

Implementasi:

- Direktori fisik pengembangan: `backend/uploads/reference-images/`.
- Maksimal satu foto untuk setiap `order_item`.
- Format yang diperbolehkan: JPEG, PNG, WebP.
- Ukuran maksimal: 5 MB per file.
- Server memeriksa signature byte file, bukan hanya MIME dari browser.
- Nama file fisik dibuat acak oleh server (UUID); nama asli hanya disimpan sebagai metadata.
- Database menyimpan `reference_image_url`, `reference_image_name`, dan `reference_image_storage_key`.
- `reference_image_storage_key` ditambahkan melalui migration baru setelah lima migration sebelumnya.
- Foto tidak dipublikasikan sebagai static directory. Upload, baca, dan hapus foto menggunakan endpoint API yang dilindungi sesi Admin.
- Mengganti foto membersihkan file sebelumnya setelah perubahan database berhasil.
- Menghapus foto tidak menghapus produk. Menghapus produk juga membersihkan file fotonya setelah penghapusan database berhasil.
- Foto hanya dapat diunggah, diganti, atau dihapus ketika status produksi produk masih `NEW` dan pesanan belum selesai.

### Batasan Deployment

Backend menggunakan Vercel Functions. Filesystem lokal pada lingkungan serverless tidak dapat dijadikan penyimpanan permanen karena file dapat tidak tersedia ketika fungsi berjalan pada instance berbeda atau setelah deployment ulang.

Oleh karena itu, penyimpanan foto permanen memerlukan layanan object storage terpisah.

API upload, baca, dan hapus foto tetap dipertahankan agar frontend tidak perlu mengalami perubahan besar ketika penyimpanan dipindahkan ke object storage.

Penyedia object storage belum ditentukan dan menjadi kebutuhan pengembangan berikutnya.

## 8. Keputusan Frontend

Keputusan teknis frontend:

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

### 8.1. Konfigurasi API dan Reverse Proxy

Frontend menggunakan alamat API relatif:

```text
/api/v1
```

Request API diteruskan melalui konfigurasi Vercel Rewrites ke domain backend.

Konfigurasi ini membuat browser mengakses API menggunakan domain frontend sendiri sehingga autentikasi cookie tidak bergantung pada izin third-party cookies.

Domain deployment:

- Frontend: `https://aneka-furniture.vercel.app`
- Backend: `https://aneka-furniturebackend.vercel.app`

Apabila domain frontend berubah, konfigurasi proxy dan `CORS_ORIGINS` backend harus disesuaikan.

### 8.2. Visual Design System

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

Warna status harus konsisten dan tidak hanya dibedakan berdasarkan warna:

- `NEW` menggunakan gaya netral.
- `IN_PRODUCTION` dan `IN_PROGRESS` menggunakan amber.
- `READY_TO_SHIP` menggunakan hijau.
- `IN_TRANSIT` menggunakan biru.
- `DELIVERED` menggunakan hijau.

Setiap status tetap menampilkan label teks.

Layout desktop menggunakan sidebar sekitar 248 px, topbar sekitar 72 px, dan area konten dengan padding 24–32 px.

Navigasi mobile berubah menjadi drawer. Data operasional disajikan sebagai tabel pada layar lebar dan card/list pada layar sempit.

Setiap halaman wajib memiliki loading, empty, error, dan success state yang jelas.

Rincian token, tipografi, komponen, responsivitas, dan aksesibilitas ditetapkan dalam `frontend/DESIGN-SYSTEM.md`.

Frontend MVP sudah diimplementasikan mengikuti keputusan ini. Status terkini terdapat di `IMPLEMENTATION-STATUS.md`.

## 9. Integrasi Generative AI

Integrasi AI direncanakan sebagai fitur tambahan Aneka Furniture dan bergantung pada kontrak API dari AI Engineer.

Kebutuhan yang direncanakan:

- Ekstraksi teks spesifikasi pesanan.
- Ringkasan produk.
- Penyusunan draf pesan konfirmasi pelanggan.
- Estimasi kompleksitas pesanan.

Konfigurasi deployment menyediakan variabel:

- `AI_PROVIDER`
- `AI_SERVICE_URL`
- `AI_COMPLEXITY_URL`

Variabel tersebut digunakan sesuai kontrak layanan AI yang tersedia.

Konfigurasi environment variable tidak otomatis berarti seluruh fitur AI telah selesai diimplementasikan dan diuji.

Fitur inti pencatatan pesanan, produksi, dan pengiriman harus tetap berfungsi ketika layanan AI tidak tersedia.

Detail Base URL, autentikasi, endpoint, request/response, timeout, dan batasan mengikuti kontrak resmi dari AI Engineer.

## 10. Keputusan Penghapusan Data

### 10.1. Produk Pesanan

Penghapusan produk hanya diperbolehkan jika:

- Status produksi masih `NEW`.
- Pesanan belum selesai.
- Pesanan tetap memiliki minimal satu produk setelah produk dihapus.

Pemeriksaan akhir dilakukan di dalam transaksi database. File foto milik produk ikut dibersihkan setelah row berhasil dihapus.

### 10.2. Pelanggan

DELETE pelanggan belum disetujui.

Endpoint `DELETE /api/v1/customers/:id` tetap mengembalikan HTTP 405 dan tidak menghapus record.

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

## 12. Deployment dan Hal yang Masih Menunggu Keputusan

### 12.1. Keputusan Deployment

Deployment publik sudah menggunakan layanan berikut:

| Komponen | Layanan |
|---|---|
| Frontend | Vercel |
| Backend | Vercel |
| Database | Neon PostgreSQL |
| Repository | GitHub |
| Reverse Proxy API | Vercel Rewrites |

Frontend dan backend menggunakan dua project Vercel terpisah yang terhubung dengan repository GitHub.

Database PostgreSQL dikelola melalui Neon.

Backend menggunakan pooled connection untuk koneksi aplikasi, sedangkan migration dari laptop menggunakan direct connection.

### 12.2. Hal yang Masih Menunggu Keputusan/Ketergantungan

- Kontrak dan penyelesaian integrasi API AI Engineer untuk fitur GenAI.
- Pemilihan dan implementasi object storage untuk penyimpanan foto referensi secara permanen.
- Pengujian integrasi dan end-to-end seluruh endpoint.
- Pengujian kompatibilitas pada berbagai browser dan perangkat.
- Pemantauan performa dan keamanan aplikasi setelah deployment.
- Pengujian masa berlaku sesi admin dan pembatasan percobaan login pada lingkungan produksi.

## 13. Catatan Dataset

Dataset Kaggle bersifat sintetis dan berfokus pada penjualan furnitur jadi.

Dataset tersebut digunakan untuk eksperimen Data Science/Machine Learning, bukan data operasional asli Aneka Furniture atau sumber transaksi aplikasi.
