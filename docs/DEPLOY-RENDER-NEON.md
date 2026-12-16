# Panduan Deploy: Render (aplikasi) + Neon (database)

Panduan ini memasang seluruh aplikasi (halaman pelanggan, dashboard admin, dan API) sebagai **satu layanan web di Render**, dengan database PostgreSQL di **Neon**. Karena frontend dan backend berada di satu alamat, cookie login berfungsi tanpa pengaturan tambahan.

> Panduan ini disusun dari pembacaan kode dan dokumentasi kedua layanan. Tampilan menu Render dan Neon bisa sedikit berbeda dari yang ditulis di sini. Jika ada yang tidak cocok, ikuti padanan terdekat di layar.

## Ringkasan alur

1. Unggah proyek ke GitHub.
2. Buat database di Neon.
3. Buat tabel dan akun admin dari laptop ke database Neon.
4. Buat layanan web di Render dan isi pengaturannya.
5. Uji, lalu lakukan langkah setelah deploy.

## Yang perlu disiapkan

- Akun **GitHub**, **Render**, dan **Neon** (Render dan Neon bisa masuk dengan akun GitHub).
- Proyek yang sudah berjalan di laptop (`npm install` sudah pernah dijalankan di `backend` dan `frontend`).
- Alamat layanan AI dari tim AI: `AI_SERVICE_URL` dan `AI_COMPLEXITY_URL`.
- Password admin yang kuat (minimal 12 karakter). **Jangan** memakai akun dummy untuk situs yang sudah online.

---

## Langkah 1: Unggah proyek ke GitHub

Di PowerShell, dari folder utama proyek (yang berisi `backend`, `frontend`, dan `package.json`):

```powershell
git init
git add .
git commit -m "Aneka Furniture"
git branch -M main
git remote add origin https://github.com/USERNAME/aneka-furniture.git
git push -u origin main
```

Ganti `USERNAME/aneka-furniture` dengan repositori yang sudah kamu buat di GitHub (kosong, tanpa README).

**Periksa bahwa file rahasia tidak ikut terunggah.** Perintah ini hanya boleh menampilkan `.env.example`:

```powershell
git ls-files | Select-String "\.env"
```

Jika ada file `.env` (tanpa `.example`) yang muncul, **jangan lanjut**. Hapus dari Git dulu (`git rm --cached backend/.env`), lalu commit ulang. Kalau repositori publik dan kunci sempat terunggah, anggap kunci itu bocor dan buat yang baru.

---

## Langkah 2: Buat database di Neon

1. Masuk ke neon.com, lalu **Create project**.
2. Nama bebas (misalnya `aneka-furniture`).
3. **Region: AWS Asia Pacific (Singapore).** Region tidak bisa diubah setelah project dibuat, dan Singapore paling dekat dengan Indonesia dan dengan region Render yang akan dipakai.
4. Klik **Connect**. Di jendela itu ada pilihan database (biasanya `neondb`), role, dan tombol **Connection pooling**. Kamu akan memakai **dua** alamat koneksi:

| Dipakai untuk | Connection pooling | Ciri alamat |
|---|---|---|
| Aplikasi di Render | **Nyala** | host mengandung `-pooler` |
| Migration dari laptop (Langkah 3) | **Mati** | host tanpa `-pooler` |

Bentuk alamatnya kira-kira:

```
postgresql://USER:PASSWORD@ep-xxxx-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require
```

### Aturan penting: bersihkan bagian setelah tanda `?`

Backend kita **menolak** alamat database yang memuat `sslmode` dan parameter SSL lain, dan akan berhenti dengan pesan error. SSL diatur lewat variabel `DATABASE_SSL`. Karena itu:

- **Untuk Render:** hapus semuanya mulai dari `?`.
  ```
  postgresql://USER:PASSWORD@ep-xxxx-pooler.ap-southeast-1.aws.neon.tech/neondb
  ```
- **Untuk migration (laptop):** tinggalkan hanya `?sslmode=require`, hapus `&channel_binding=require`.
  ```
  postgresql://USER:PASSWORD@ep-xxxx.ap-southeast-1.aws.neon.tech/neondb?sslmode=require
  ```

Simpan kedua alamat itu di catatan pribadi (bukan di grup, bukan di kode). Jika password mengandung karakter khusus seperti `@` atau `#`, ubah menjadi bentuk URL (`@` menjadi `%40`).

---

## Langkah 3: Buat tabel dan akun admin dari laptop

Di PowerShell, masuk ke folder `backend`, lalu isi `DATABASE_URL` **hanya untuk jendela PowerShell ini** dengan alamat **langsung** (tanpa `-pooler`, dengan `?sslmode=require`):

```powershell
cd backend
$env:DATABASE_URL="postgresql://USER:PASSWORD@ep-xxxx.ap-southeast-1.aws.neon.tech/neondb?sslmode=require"
npm run migrate:up
npm run admin:create
```

- `migrate:up` membuat semua tabel, termasuk kolom estimasi kompleksitas.
- `admin:create` meminta nama, email, dan password admin. Ketik pelan-pelan, satu kali Enter per pertanyaan, tanpa menempel. Untuk situs online, pakai **email asli** dan **password kuat**.
- Nilai `$env:DATABASE_URL` hilang saat jendela PowerShell ditutup. File `.env` lokalmu tidak berubah.

**Periksa:** di Neon, buka menu **Tables**. Tabel seperti `customers`, `orders`, `order_items`, `deliveries`, dan `products` harus sudah ada.

---

## Langkah 4: Buat layanan web di Render

1. Masuk ke render.com, klik **New +**, lalu **Web Service**, dan hubungkan repositori GitHub tadi.
2. Isi kolom berikut:

| Kolom | Isi |
|---|---|
| Name | bebas, misalnya `aneka-furniture` (jadi bagian alamat situs) |
| Region | **Singapore** |
| Branch | `main` |
| Root Directory | kosongkan |
| Runtime / Language | Node |
| Build Command | `npm run build:hosting` |
| Start Command | `npm start` |
| Instance Type | Free |

> **Jangan memakai** `npm install` atau `npm run setup` sebagai Build Command. Karena `NODE_ENV=production` diisi di bawah, perintah itu melewati paket pengembangan dan build frontend gagal dengan pesan `vite: not found`. Perintah `npm run build:hosting` sudah mengatasinya.

3. Buka bagian **Environment Variables** dan isi:

| Variabel | Nilai |
|---|---|
| `NODE_VERSION` | `22.12.0` |
| `NODE_ENV` | `production` |
| `DATABASE_URL` | alamat **pooled**, **tanpa** bagian `?...` (Langkah 2) |
| `DATABASE_SSL` | `true` |
| `TRUST_PROXY_HOPS` | `1` |
| `AI_PROVIDER` | `team` |
| `AI_SERVICE_URL` | alamat endpoint `extract-order` dari tim AI |
| `AI_COMPLEXITY_URL` | alamat endpoint `predict-complexity` dari tim AI |

Opsional, hanya jika memakai Gemini langsung sebagai cadangan: `GEMINI_API_KEY` (dan ubah `AI_PROVIDER` menjadi `gemini`).

Tidak perlu mengisi `PORT` (Render mengisinya sendiri) dan `CORS_ORIGINS` (frontend dan backend satu alamat).

4. (Opsional) Di bagian pengaturan lanjutan, isi **Health Check Path** dengan `/api/v1/health`.
5. Klik **Create Web Service**. Pantau tab **Logs**. Deploy berhasil jika muncul tulisan seperti `Aneka Furniture API berjalan` dan `Environment: production`.
6. Buka alamat `https://NAMA-KAMU.onrender.com`.

Setiap kali kamu mengubah variabel lingkungan atau mengunggah perubahan ke GitHub, Render akan men-deploy ulang otomatis.

---

## Langkah 5: Uji setelah online

Urutan pengujian:

1. `https://NAMA-KAMU.onrender.com/api/v1/health` menampilkan `status: ok`.
2. `/` menampilkan halaman profil toko.
3. `/progres` tampil (kosong jika belum ada pesanan).
4. `/out`: login dengan akun admin dari Langkah 3. Setelah login kamu masuk ke `/admin`. **Bookmark `/out`**.
5. Buat satu pelanggan dan satu pesanan.
6. Coba panel "Isi otomatis dari chat customer" dan estimasi kompleksitas.
7. Buka situs dari HP.

---

## Langkah setelah deploy

- **Isi data toko.** Ubah `frontend/src/config/store-profile.js` (alamat, telepon, jam buka, WhatsApp). Simpan, lalu `git add . && git commit -m "Data toko" && git push`. Render men-deploy ulang sendiri.
- **Daftarkan ke Google Search Console** supaya beranda cepat terbaca. Halaman `/progres`, `/admin`, dan `/out` sudah diberi penanda tidak diindeks.
- **Cadangan data.** Neon gratis tidak menjamin cadangan. Ekspor database secara berkala (misalnya dengan `pg_dump` ke alamat langsung Neon) dan simpan di tempat aman.
- **Domain sendiri** (opsional, berbayar): bisa dipasang di Render dan HTTPS-nya tetap otomatis.

---

## Batasan paket gratis yang perlu diketahui

| Hal | Dampak |
|---|---|
| Layanan Render gratis tidur saat sepi | Kunjungan pertama setelah lama sepi bisa menunggu sekitar satu menit. |
| Database Neon tidur saat sepi | Permintaan pertama setelah lama sepi bisa gagal sekali (batas waktu koneksi backend 5 detik). Muat ulang halaman. |
| Penyimpanan file di Render gratis bersifat sementara | **Foto referensi hilang** saat layanan restart atau deploy ulang. Data pesanan tetap aman di database. |
| Neon gratis tanpa cadangan terjamin | Lakukan ekspor berkala. |

Jika toko akan memakai aplikasi ini sungguhan, pertimbangkan paket berbayar untuk backend yang selalu menyala, dan penyimpanan foto terpisah. Bagian penyimpanan foto belum dikerjakan di kode.

---

## Pemecahan masalah

| Gejala | Kemungkinan penyebab dan solusi |
|---|---|
| Build gagal: `vite: not found` | Build Command bukan `npm run build:hosting`. |
| Aplikasi berhenti, pesan soal parameter SSL pada `DATABASE_URL` | Masih ada `?sslmode=...` di `DATABASE_URL` Render. Hapus semua setelah `?`. |
| Aplikasi gagal terhubung ke database | Periksa `DATABASE_URL`, pastikan `DATABASE_SSL=true`, dan password sudah benar (karakter khusus diubah ke bentuk URL). |
| Login berhasil tapi dashboard menolak | Pastikan membuka alamat `https://` dan `NODE_ENV=production` serta `TRUST_PROXY_HOPS=1` sudah diisi. |
| Login terkunci setelah salah 5 kali | Tunggu 15 menit atau restart layanan (penghitungnya ada di memori). |
| Fitur AI: "belum dikonfigurasi" | `AI_SERVICE_URL` atau `AI_COMPLEXITY_URL` kosong, atau `AI_PROVIDER` bukan `team`. |
| Fitur AI: "layanan sedang sibuk" | Gangguan sementara di layanan tim AI. Coba lagi beberapa saat. |
| Halaman pertama sangat lambat | Layanan Render sedang bangun dari tidur. Tunggu sekitar satu menit. |
| Tabel tidak ada / error "relation does not exist" | Migration belum dijalankan ke database Neon yang benar (ulangi Langkah 3). |
| Foto referensi hilang | Wajar pada paket gratis (penyimpanan sementara). |
