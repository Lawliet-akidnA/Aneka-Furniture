# Aneka Furniture — Sistem Manajemen Pesanan & Monitoring Pengiriman

Aplikasi web untuk Admin Toko: pelanggan, pesanan custom + foto referensi, monitoring produksi, jadwal pengiriman, dan dashboard.

- `frontend/` React 19 + Vite 8 + Tailwind 4
- `backend/` Node.js + Express 5 + PostgreSQL
- `docs/` keputusan proyek, status, dan kontrak API

## 1. Prasyarat

- Node.js **22.12** atau lebih baru (termasuk npm)
- PostgreSQL (disarankan versi 14 ke atas)

## 2. Buat database

Lewat pgAdmin, atau:

```sql
CREATE DATABASE aneka_furniture;
```

## 3. Pasang dependensi

Jalankan di folder utama proyek. Di PowerShell gunakan `npm.cmd` bila `npm` diblokir.

```bash
npm run setup
```

## 4. Environment variables

Salin `backend/.env.example` menjadi `backend/.env`, lalu sesuaikan.

| Variabel | Wajib | Keterangan |
|---|---|---|
| `DATABASE_URL` | Ya | `postgresql://USER:PASSWORD@localhost:5432/aneka_furniture`. Karakter khusus pada password harus di-URL-encode (`@` menjadi `%40`). |
| `NODE_ENV` | Tidak | `development` (default) atau `production`. |
| `PORT` | Tidak | Default `3000`. Jika diubah saat development, ubah juga target proxy di `frontend/vite.config.js`. |
| `DATABASE_SSL` | Tidak | `false` untuk database lokal. |
| `DATABASE_SSL_CA_PATH` | Tidak | Sertifikat CA bila `DATABASE_SSL=true`. |
| `CORS_ORIGINS` | Tidak | Hanya untuk frontend yang berada di alamat lain. |

Frontend tidak memerlukan `.env`. `VITE_API_BASE_URL` hanya diisi bila API berada di server terpisah. **Jika Anda punya `frontend/.env` lama berisi `http://localhost:3000/api/v1`, hapus**, karena akses dari HP akan gagal.

## 5. Siapkan tabel dan akun Admin

```bash
npm run migrate
npm run admin:create
```

Password minimal 12 karakter. Jalankan di terminal interaktif.

Perintah migration tidak membaca `DATABASE_SSL`. Untuk database hosting yang mewajibkan SSL, atur variabel `PGSSLMODE` sesuai petunjuk penyedia.

## 6. Menjalankan

### Mode development (dua terminal)

```bash
npm run dev:backend
npm run dev:frontend
```

Buka <http://localhost:5173>.

### Mode satu server

```bash
npm run build
npm start
```

Buka <http://localhost:3000>. Backend menyajikan hasil build frontend. Jalankan ulang `npm start` setiap kali selesai build.

## 7. Membuka dari HP atau tablet

1. Hubungkan HP ke Wi-Fi yang sama dengan komputer.
2. Cari alamat IPv4 komputer (`ipconfig` di Windows).
3. Buka `http://ALAMAT-IP:5173` (development) atau `http://ALAMAT-IP:3000` (satu server).
4. Izinkan Node.js pada firewall bila diminta.

Gunakan `NODE_ENV=development` untuk akses HTTP seperti ini. Dengan `production`, cookie login hanya dikirim lewat HTTPS.

## 8. Layanan pendukung dan data

- Satu-satunya layanan wajib adalah PostgreSQL.
- Foto referensi disimpan di `backend/uploads/reference-images/`. Cadangkan folder ini bersama database.
- Font DM Sans dan Manrope dimuat dari Google Fonts; tanpa internet dipakai font sistem.
- Integrasi GenAI belum dibuat karena kontrak API-nya belum tersedia.

## 9. Pemeriksaan

```bash
npm run check --prefix backend
npm run build
```

- `GET /api/v1/health` — server hidup
- `GET /api/v1/health/database` — koneksi database

## Masalah umum

| Gejala | Penyebab dan solusi |
|---|---|
| "Tidak dapat terhubung ke Backend" atau error proxy | Backend belum berjalan. |
| Login berhasil lalu kembali ke halaman login | `NODE_ENV=production` tanpa HTTPS. |
| Terlalu banyak percobaan login | Tunggu 15 menit atau restart backend. |
| Port 5173 atau 3000 sudah dipakai | Hentikan proses yang memakai port tersebut. |

Status pengujian ada di `docs/IMPLEMENTATION-STATUS.md`.

## Deploy ke internet

Panduan langkah demi langkah (Render + Neon): [`docs/DEPLOY-RENDER-NEON.md`](docs/DEPLOY-RENDER-NEON.md).
