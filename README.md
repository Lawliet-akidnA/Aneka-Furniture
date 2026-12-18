# Aneka Furniture - Sistem Manajemen Pesanan & Monitoring Pengiriman

Aplikasi web untuk membantu Admin Toko mengelola pelanggan, pesanan custom, foto referensi produk, monitoring produksi, jadwal pengiriman, dan dashboard operasional Aneka Furniture.

## Teknologi

| Bagian | Teknologi |
|---|---|
| Frontend | React 19.3.1 |
| Build Tool | Vite 8.4.0 |
| Styling | Tailwind CSS 4 |
| Routing | React Router 7 |
| Server State | TanStack Query 5 |
| Form | React Hook Form + Zod 4 |
| Backend | Node.js 22.12+ |
| API | Express 5 |
| Database | PostgreSQL |
| Database Driver | node-postgres (`pg`) |
| Migration | node-pg-migrate |
| Upload File | Multer |
| Deployment | Vercel |
| Database Hosting | Neon PostgreSQL |
| Version Control | GitHub |

## Struktur Proyek

```text
AnekaFurniture/
├── backend/
│   ├── src/
│   ├── scripts/
│   ├── migrations/
│   ├── uploads/
│   ├── .env.example
│   └── package.json
│
├── frontend/
│   ├── src/
│   └── package.json
│
├── docs/
│   ├── DESIGN-SYSTEM.md
│   ├── IMPLEMENTATION-STATUS.md
│   └── DEPLOY-VERCEL-NEON.md
│
└── README.md
```

## 1. Prasyarat

Sebelum menjalankan proyek, pastikan sudah tersedia:

- Node.js versi **22.12.0 atau lebih baru**.
- npm.
- PostgreSQL versi 14 atau lebih baru, atau database PostgreSQL yang dapat diakses melalui jaringan.
- Git.

## 2. Persiapan Database

### PostgreSQL Lokal

Buat database melalui pgAdmin atau jalankan perintah SQL:

```sql
CREATE DATABASE aneka_furniture;
```

### Neon PostgreSQL

Jika menggunakan Neon, buat database melalui dashboard Neon dan ambil connection string.

Gunakan pooled connection untuk koneksi aplikasi backend dan direct connection untuk menjalankan migration dari lingkungan lokal.

Simpan connection string dengan aman dan jangan mengunggahnya ke GitHub.

## 3. Instalasi Dependensi

Instalasi dependensi dilakukan secara terpisah pada masing-masing folder.

**Backend:**

```bash
cd backend
npm install
```

**Frontend:**

Buka terminal baru:

```bash
cd frontend
npm install
```

Jika menggunakan PowerShell dan perintah `npm` diblokir, gunakan `npm.cmd`.

## 4. Konfigurasi Environment Variables

Salin file:

```text
backend/.env.example
```

Menjadi:

```text
backend/.env
```

Kemudian sesuaikan konfigurasi berikut.

### Konfigurasi Aplikasi dan Database

| Variabel | Keterangan |
|---|---|
| `NODE_ENV` | Mode aplikasi: `development` atau `production`. |
| `PORT` | Port backend, default `3000`. |
| `DATABASE_URL` | Connection string PostgreSQL. |
| `DATABASE_SSL` | `false` untuk database lokal atau `true` untuk database hosting yang memerlukan SSL. |
| `DATABASE_SSL_CA_PATH` | Lokasi sertifikat CA dalam format PEM apabila diperlukan. |
| `CORS_ORIGINS` | Daftar origin frontend yang diizinkan, dipisahkan dengan koma. |
| `TRUST_PROXY_HOPS` | Jumlah proxy tepercaya di depan backend. |

### Konfigurasi Gemini

| Variabel | Keterangan |
|---|---|
| `GEMINI_API_KEY` | API key Google Gemini. |
| `GEMINI_MODEL` | Nama model Gemini, default `gemini-2.5-flash`. |
| `GEMINI_BASE_URL` | Alamat dasar API Gemini. |
| `GEMINI_TIMEOUT_MS` | Batas waktu permintaan Gemini dalam milidetik. |

### Konfigurasi Layanan AI Tim

| Variabel | Keterangan |
|---|---|
| `AI_PROVIDER` | Memilih provider `gemini` atau `team`. |
| `AI_SERVICE_URL` | Endpoint layanan AI tim untuk ekstraksi pesanan. |
| `AI_SERVICE_TIMEOUT_MS` | Batas waktu permintaan layanan AI tim. |
| `AI_COMPLEXITY_URL` | Endpoint estimasi kompleksitas pesanan. |

**Catatan:**

- Jangan mengunggah file `.env` ke GitHub.
- API key Gemini hanya disimpan di backend.
- `AI_PROVIDER=gemini` menggunakan Gemini secara langsung.
- `AI_PROVIDER=team` menggunakan layanan AI tim.
- `AI_COMPLEXITY_URL` digunakan untuk estimasi kompleksitas pesanan.
- Variabel AI digunakan sesuai provider dan layanan yang tersedia.
- Frontend menggunakan API relatif `/api/v1` melalui Vercel Rewrites. `VITE_API_BASE_URL` tidak perlu diisi apabila konfigurasi fallback tersebut digunakan.
- Jika password database mengandung karakter khusus, gunakan URL encoding pada connection string.

## 5. Menyiapkan Database dan Akun Admin

Pastikan database sudah tersedia dan `DATABASE_URL` sudah diarahkan ke database yang benar.

Masuk ke folder backend:

```bash
cd backend
```

Jalankan migration:

```bash
npm run migrate
```

Buat akun Admin:

```bash
npm run admin:create
```

Pembuatan akun Admin dilakukan melalui terminal interaktif. Password minimal 12 karakter.

**Catatan:** Untuk database hosting seperti Neon, pastikan koneksi migration menggunakan konfigurasi SSL yang sesuai dengan implementasi script migration.

## 6. Menjalankan Aplikasi

### Mode Development

Jalankan backend dan frontend menggunakan dua terminal terpisah.

**Terminal pertama — Backend:**

```bash
cd backend
npm run dev
```

Backend berjalan menggunakan Nodemon.

**Terminal kedua — Frontend:**

```bash
cd frontend
npm run dev
```

Buka aplikasi melalui:

```text
http://localhost:5173
```

Frontend meneruskan request API ke backend melalui konfigurasi proxy Vite.

### Mode Production Lokal (Satu Server)

Build frontend terlebih dahulu:

```bash
cd frontend
npm run build
```

Kemudian jalankan backend:

```bash
cd backend
npm start
```

Backend menyajikan hasil build frontend apabila konfigurasi penyajian frontend pada backend diaktifkan.

Aplikasi dapat diakses melalui:

```text
http://localhost:3000
```

## 7. Mengakses Aplikasi dari HP atau Tablet

Untuk pengujian melalui jaringan lokal:

1. Hubungkan HP atau tablet ke Wi-Fi yang sama dengan komputer.
2. Cari alamat IPv4 komputer menggunakan perintah `ipconfig` pada Windows.
3. Jalankan backend dan frontend dalam mode development.
4. Buka alamat berikut melalui browser HP:

```text
http://ALAMAT-IP-KOMPUTER:5173
```

5. Izinkan Node.js melalui Windows Firewall jika diminta.

Gunakan konfigurasi development untuk akses HTTP lokal. Pada production, cookie autentikasi menggunakan HTTPS.

## 8. Penyimpanan Foto Referensi

Foto referensi digunakan sebagai acuan produk dalam pesanan custom.

Ketentuan upload:

- Format JPEG, PNG, dan WebP.
- Ukuran maksimal 5 MB per file.
- Maksimal satu foto untuk setiap produk dalam pesanan.
- Nama file fisik dibuat secara acak oleh server.
- Akses foto dilakukan melalui endpoint API yang dilindungi autentikasi Admin.

Pada pengembangan lokal, foto disimpan di:

```text
backend/uploads/reference-images/
```

**Catatan deployment:**

Filesystem lokal pada Vercel Functions tidak dapat dijadikan penyimpanan permanen. Untuk penggunaan production, foto referensi memerlukan layanan object storage agar file tetap tersedia setelah deployment atau perpindahan instance.

## 9. Pemeriksaan Aplikasi

### Pemeriksaan Backend

```bash
cd backend
npm run check
```

### Build Frontend

```bash
cd frontend
npm run build
```

Endpoint pemeriksaan:

| Endpoint | Fungsi |
|---|---|
| `GET /api/v1/health` | Memeriksa apakah server berjalan. |
| `GET /api/v1/health/database` | Memeriksa koneksi database. |

Status implementasi dan pengujian dapat dilihat pada:

```text
docs/IMPLEMENTATION-STATUS.md
```

## 10. Deployment

Aplikasi menggunakan layanan berikut:

| Komponen | Platform |
|---|---|
| Frontend | Vercel |
| Backend | Vercel |
| Database | Neon PostgreSQL |
| Repository | GitHub |
| API Proxy | Vercel Rewrites |

Frontend dan backend dideploy sebagai dua project Vercel terpisah.

Domain aplikasi:

- **Frontend:** https://aneka-furniture.vercel.app
- **Backend:** https://aneka-furniturebackend.vercel.app

Frontend menggunakan reverse proxy melalui Vercel Rewrites untuk meneruskan request `/api/v1` ke backend.

Apabila domain frontend berubah, sesuaikan konfigurasi `CORS_ORIGINS` pada backend dan konfigurasi rewrite frontend.

Panduan deployment:

[`docs/DEPLOY-VERCEL-NEON.md`](docs/DEPLOY-VERCEL-NEON.md)

## 11. Masalah Umum

| Gejala | Kemungkinan penyebab dan solusi |
|---|---|
| Tidak dapat terhubung ke backend | Pastikan backend berjalan dan konfigurasi proxy Vite sudah benar. |
| Error CORS | Periksa `CORS_ORIGINS` dan pastikan domain frontend sudah diizinkan. |
| Login berhasil lalu kembali ke halaman login | Periksa konfigurasi cookie, HTTPS, reverse proxy, dan sesi Admin. |
| Terlalu banyak percobaan login | Tunggu sampai batas pembatasan login berakhir. |
| Port 5173 atau 3000 sudah digunakan | Hentikan proses lain yang menggunakan port tersebut. |
| Foto tidak tersedia setelah deployment | Periksa konfigurasi penyimpanan foto production. |
| Database tidak dapat diakses | Periksa `DATABASE_URL`, SSL, dan status database Neon. |

## Dokumentasi Tambahan

- `docs/DESIGN-SYSTEM.md` — Pedoman desain dan komponen frontend.
- `docs/IMPLEMENTATION-STATUS.md` — Status implementasi dan pengujian aplikasi.
- `docs/DEPLOY-VERCEL-NEON.md` — Panduan deployment ke Vercel dan Neon PostgreSQL.
