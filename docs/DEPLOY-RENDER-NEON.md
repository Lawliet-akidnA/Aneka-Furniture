# Panduan Deploy Aneka Furniture: Vercel (Frontend & Backend) + Neon (Database)

Panduan ini menjelaskan cara melakukan deployment aplikasi Aneka Furniture menggunakan **Vercel untuk frontend dan backend**, serta **Neon sebagai database PostgreSQL**.

Frontend dan backend di-deploy sebagai dua project Vercel yang terpisah, tetapi keduanya tetap terhubung ke satu repository GitHub. Frontend menggunakan React dan Vite, sedangkan backend menggunakan Node.js, Express, dan PostgreSQL.

Aplikasi yang di-deploy mencakup halaman pelanggan, dashboard admin, REST API, autentikasi admin, serta integrasi layanan AI dari tim.

> Panduan ini menggunakan konfigurasi deployment Aneka Furniture yang sudah diterapkan. Nama project, domain, dan beberapa tampilan menu Vercel dapat berbeda tergantung akun dan konfigurasi masing-masing.

## Ringkasan alur deployment

1. Menyiapkan repository proyek di GitHub.
2. Membuat database PostgreSQL di Neon.
3. Menghubungkan database Neon dan menjalankan migration.
4. Membuat project backend di Vercel.
5. Membuat project frontend di Vercel.
6. Mengatur reverse proxy API dan autentikasi cookie.
7. Menguji aplikasi setelah deployment.

## Yang perlu disiapkan

- Akun GitHub.
- Akun Vercel.
- Akun Neon.
- Proyek Aneka Furniture yang sudah berjalan di laptop.
- Node.js dan npm.
- Repository GitHub yang berisi folder `backend`, `frontend`, dan dokumentasi proyek.
- URL layanan AI dari tim AI:
  - `AI_SERVICE_URL`
  - `AI_COMPLEXITY_URL`
- Email dan password admin yang kuat, minimal 12 karakter.

## Langkah 1: Unggah proyek ke GitHub

Pastikan seluruh proyek sudah berada di repository GitHub.

Struktur proyek:

```text
AnekaFurniture/
├── backend/
│   ├── src/
│   ├── scripts/
│   ├── package.json
│   └── ...
├── frontend/
│   ├── src/
│   ├── public/
│   ├── package.json
│   ├── vercel.json
│   └── ...
├── docs/
└── package.json
```

Jika repository belum terhubung dengan GitHub, jalankan perintah berikut dari folder utama proyek:

```powershell
git init
git add .
git commit -m "Initial commit Aneka Furniture"
git branch -M main
git remote add origin https://github.com/USERNAME/AnekaFurniture.git
git push -u origin main
```

Ganti `USERNAME/AnekaFurniture` sesuai repository GitHub milikmu.

**Periksa file rahasia sebelum melakukan deployment.**

```powershell
git ls-files | Select-String "\.env"
```

Pastikan file `.env` asli tidak ikut terunggah. File `.env.example` boleh disertakan selama tidak berisi kredensial asli.

Jika file `.env` sudah terlanjur masuk Git, keluarkan dari pelacakan:

```powershell
git rm --cached backend/.env
```

Kemudian commit ulang. Jika kredensial sempat masuk ke repository publik, segera ganti kredensial tersebut.

---

## Langkah 2: Membuat database di Neon

1. Buka https://neon.com.
2. Login atau daftar menggunakan akun GitHub.
3. Pilih **Create Project**.
4. Isi nama project, misalnya `aneka-furniture`.
5. Pilih region AWS Asia Pacific (Singapore).
6. Buat project dan tunggu sampai database tersedia.

Setelah project berhasil dibuat, buka menu **Connect**.

Kita akan menggunakan dua jenis alamat database:

| Penggunaan | Jenis koneksi | Keterangan |
|---|---|---|
| Backend di Vercel | Pooled connection | Host memiliki `-pooler` |
| Migration dari laptop | Direct connection | Host tanpa `-pooler` |

Contoh alamat koneksi:

```text
postgresql://USER:PASSWORD@ep-xxxx-pooler.ap-southeast-1.aws.neon.tech/neondb
```

### Aturan DATABASE_URL

Backend Aneka Furniture mengatur SSL melalui variabel `DATABASE_SSL`. Karena itu, alamat database untuk backend Vercel tidak boleh mengandung parameter `sslmode` atau parameter SSL lain yang ditolak oleh konfigurasi backend.

Untuk backend Vercel, gunakan pooled connection tanpa bagian setelah tanda `?`.

Contoh:

```text
postgresql://USER:PASSWORD@ep-xxxx-pooler.ap-southeast-1.aws.neon.tech/neondb
```

Untuk migration dari laptop, gunakan direct connection dengan parameter:

```text
?sslmode=require
```

Contoh:

```text
postgresql://USER:PASSWORD@ep-xxxx.ap-southeast-1.aws.neon.tech/neondb?sslmode=require
```

Jika password mengandung karakter khusus seperti `@` atau `#`, gunakan URL encoding yang sesuai, misalnya `@` menjadi `%40`.

Simpan alamat database di tempat aman. Jangan memasukkannya ke source code atau repository GitHub.

---

## Langkah 3: Membuat tabel dan akun admin

Sebelum backend di-deploy, buat seluruh tabel database dan akun admin menggunakan koneksi langsung Neon dari laptop.

Buka PowerShell dan masuk ke folder backend:

```powershell
cd backend
```

Atur `DATABASE_URL` untuk sesi PowerShell tersebut:

```powershell
$env:DATABASE_URL="postgresql://USER:PASSWORD@ep-xxxx.ap-southeast-1.aws.neon.tech/neondb?sslmode=require"
```

Jalankan migration:

```powershell
npm run migrate:up
```

Jika migration berhasil, lanjutkan membuat akun admin:

```powershell
npm run admin:create
```

Ikuti instruksi yang muncul di terminal, seperti nama, email, dan password admin.

Gunakan email yang benar dan password yang kuat.

**Catatan:**
- Pastikan `DATABASE_URL` mengarah ke database Neon yang benar.
- Jangan menggunakan database lokal jika tujuannya membuat akun admin untuk website produksi.
- Variabel `$env:DATABASE_URL` hanya berlaku pada jendela PowerShell tersebut.
- Tutup terminal setelah selesai agar variabel sementara tidak digunakan lagi.

Periksa melalui Neon pada bagian **Tables**. Pastikan tabel seperti `customers`, `orders`, `order_items`, `deliveries`, dan `products` sudah tersedia.

---

## Langkah 4: Deployment Backend di Vercel

Backend dan frontend dibuat sebagai dua project Vercel terpisah.

Pertama, kita deploy backend.

1. Buka https://vercel.com/dashboard.
2. Login menggunakan akun GitHub.
3. Klik **Add New → Project**.
4. Pilih repository GitHub Aneka Furniture.
5. Buat project backend dengan nama yang mudah dikenali, misalnya `aneka-furniturebackend`.

### Pengaturan project backend

| Pengaturan | Nilai |
|---|---|
| Project Name | `aneka-furniturebackend` |
| Framework Preset | Express atau Other, sesuai deteksi project |
| Root Directory | `backend` |
| Branch | `main` |

Pastikan Root Directory mengarah ke folder `backend`, bukan folder utama repository.

Jangan mengubah Build Command atau Output Directory secara sembarangan. Ikuti konfigurasi backend yang sudah disiapkan untuk deployment Vercel.

### Environment Variables backend

Buka **Settings → Environment Variables**, kemudian tambahkan variabel berikut:

| Nama variabel | Nilai |
|---|---|
| `NODE_ENV` | `production` |
| `DATABASE_URL` | Neon pooled connection tanpa parameter `?` |
| `DATABASE_SSL` | `true` |
| `TRUST_PROXY_HOPS` | `1` |
| `CORS_ORIGINS` | Domain frontend yang diizinkan |
| `AI_PROVIDER` | `team` |
| `AI_SERVICE_URL` | URL endpoint `extract-order` dari tim AI |
| `AI_SERVICE_TIMEOUT_MS` | `30000` |
| `AI_COMPLEXITY_URL` | URL endpoint `predict-complexity` dari tim AI |

Contoh nilai `CORS_ORIGINS`:

```text
http://localhost:5173,https://aneka-furniture.vercel.app
```

Jika masih menggunakan domain frontend lama, domain tersebut juga boleh dipertahankan selama memang diperlukan.

**Penting:**
- Jangan membuat variabel `CORS_ORIGINS` duplikat jika sudah tersedia. Edit variabel yang ada.
- Pilih environment Production dan Preview sesuai kebutuhan.
- Jangan memasukkan password database ke variabel frontend.
- Jangan mengisi `PORT` secara manual jika aplikasi sudah menggunakan mekanisme deployment Vercel.
- `GEMINI_API_KEY` tidak diperlukan jika menggunakan layanan AI tim dengan `AI_PROVIDER=team`.

Klik Save setelah seluruh variabel selesai dimasukkan.

### Deploy backend

Klik Deploy dan tunggu sampai deployment berhasil.

Setelah selesai, Vercel akan memberikan alamat backend, misalnya:

```text
https://aneka-furniturebackend.vercel.app
```

Uji health endpoint:

```text
https://aneka-furniturebackend.vercel.app/api/v1/health
```

Hasil yang diharapkan:

```json
{
  "status": "ok"
}
```

Jika health endpoint berhasil, backend dan koneksi database sudah dapat digunakan.

---

## Langkah 5: Deployment Frontend di Vercel

Setelah backend berhasil di-deploy, lanjutkan membuat project frontend.

1. Kembali ke Vercel Dashboard.
2. Klik **Add New → Project**.
3. Pilih repository GitHub Aneka Furniture yang sama.
4. Buat project frontend, misalnya `aneka-furniturefrontend`.

### Pengaturan project frontend

| Pengaturan | Nilai |
|---|---|
| Project Name | `aneka-furniturefrontend` |
| Framework Preset | Vite |
| Root Directory | `frontend` |
| Branch | `main` |
| Build Command | `npm run build` |
| Output Directory | `dist` |

Pastikan Root Directory menunjuk ke folder `frontend`.

Klik Deploy dan tunggu sampai status deployment menjadi Ready.

Vercel akan memberikan domain frontend, misalnya:

```text
https://aneka-furniture.vercel.app
```

Domain tersebut digunakan untuk mengakses website pelanggan dan dashboard admin.

---

## Langkah 6: Mengatur Reverse Proxy API

Bagian ini penting agar autentikasi admin dapat berjalan meskipun browser memblokir third-party cookies.

Karena frontend dan backend berada di dua domain Vercel yang berbeda, request API perlu melewati domain frontend terlebih dahulu.

Dengan reverse proxy, browser akan mengakses API melalui domain frontend, kemudian Vercel meneruskan request ke backend.

### 1. Konfigurasi frontend/vercel.json

Buka file:

```text
frontend/vercel.json
```

Isi file dengan konfigurasi berikut:

```json
{
  "rewrites": [
    {
      "source": "/api/v1/(.*)",
      "destination": "https://aneka-furniturebackend.vercel.app/api/v1/$1"
    },
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ]
}
```

Ganti domain backend dengan domain backend Vercel yang sebenarnya jika berbeda.

Urutan rewrite harus diperhatikan:
- Request `/api/v1/...` diteruskan ke backend.
- Request halaman lainnya diarahkan ke `index.html` agar React Router dapat menangani navigasi.

### 2. Konfigurasi API frontend

Buka file:

```text
frontend/src/services/api.js
```

Pastikan konfigurasi API menggunakan:

```js
const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || '/api/v1'
).replace(/\/+$/, '');
```

Dengan konfigurasi tersebut, jika `VITE_API_BASE_URL` tidak tersedia, frontend otomatis menggunakan `/api/v1`.

Jika variabel `VITE_API_BASE_URL` sebelumnya pernah diisi dengan URL backend secara langsung, jangan biarkan nilai tersebut mengarahkan request melewati domain backend.

### 3. Pastikan konfigurasi cookie backend

Cookie autentikasi admin menggunakan pengaturan seperti:

```js
const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: env.nodeEnv === 'production',
  sameSite: env.nodeEnv === 'production' ? 'none' : 'lax',
  path: '/api/v1'
};
```

Jangan mengubah konfigurasi cookie yang sudah berhasil diuji tanpa alasan yang jelas.

Dengan reverse proxy, browser menerima cookie melalui domain frontend, sehingga cookie menjadi first-party dari sudut pandang browser.

### 4. Commit dan push perubahan

Setelah konfigurasi reverse proxy selesai, jalankan:

```bash
git add frontend/vercel.json frontend/src/services/api.js
git commit -m "fix: configure frontend API proxy"
git push origin main
```

Vercel akan mendeteksi perubahan GitHub dan melakukan deployment ulang frontend secara otomatis.

---

## Langkah 7: Pengujian setelah deployment

Setelah frontend dan backend berstatus Ready, lakukan pengujian berikut.

| No. | Pengujian | Hasil yang diharapkan |
|---|---|---|
| 1 | Buka halaman utama `/` | Profil toko tampil |
| 2 | Buka halaman `/progres` | Halaman progres pesanan tampil |
| 3 | Buka halaman `/out` | Halaman login admin tampil |
| 4 | Login menggunakan akun admin | Berhasil masuk ke `/admin` |
| 5 | Buka dashboard | Data ringkasan tampil |
| 6 | Buka menu Customers | Data pelanggan tampil |
| 7 | Buka menu Orders | Data pesanan tampil |
| 8 | Buka menu Production | Data produksi tampil |
| 9 | Buka menu Deliveries | Data pengiriman tampil |
| 10 | Uji fitur AI | Ekstraksi pesanan dan estimasi kompleksitas berfungsi |
| 11 | Uji dari HP | Tampilan responsif |

### Pengujian cookie admin

Buka browser Chrome dan aktifkan kembali pengaturan **Block third-party cookies**.

Kemudian:

1. Buka website Aneka Furniture.
2. Akses `/out`.
3. Login menggunakan akun admin.
4. Buka dashboard `/admin`.
5. Pastikan dashboard tidak kembali ke halaman utama.

Periksa juga Network di DevTools.

Request API seharusnya menggunakan domain frontend, misalnya:

```text
https://aneka-furniture.vercel.app/api/v1/dashboard/summary
```

Cookie `admin_session` seharusnya tersimpan pada domain frontend.

---

## Langkah setelah deployment

### 1. Mengatur informasi toko

Informasi toko dapat diperbarui melalui:

```text
frontend/src/config/store-profile.js
```

Sesuaikan:
- Nama toko.
- Alamat toko.
- Nomor telepon.
- Jam operasional.
- WhatsApp.
- Informasi profil toko lainnya.

Setelah selesai, lakukan commit dan push:

```bash
git add .
git commit -m "Update store profile"
git push origin main
```

Vercel akan melakukan deployment ulang otomatis.

### 2. Menggunakan domain yang lebih mudah dibagikan

Jika ingin menggunakan domain yang lebih singkat, kamu dapat menambahkan domain sendiri melalui:

**Vercel → Project → Settings → Domains**

Domain utama frontend harus diarahkan ke project frontend.

Jika domain frontend berubah, periksa kembali:
- `CORS_ORIGINS` pada backend.
- Domain yang digunakan untuk mengakses website.
- Konfigurasi proxy frontend.
- Cookie autentikasi dan sesi admin.

Jangan menghapus domain lama sebelum domain baru berhasil diuji.

### 3. Backup database

Neon menyediakan database PostgreSQL yang dapat dicadangkan secara mandiri.

Lakukan ekspor data secara berkala menggunakan `pg_dump` dengan koneksi langsung Neon.

Simpan file backup di tempat aman dan jangan mengunggahnya ke repository publik.

### 4. Memantau deployment

Periksa kedua project secara berkala melalui Vercel Dashboard:

- Project frontend: memantau deployment React dan Vite.
- Project backend: memantau deployment Express dan API.

Jika terjadi error, periksa bagian Deployments dan Runtime Logs.

---

## Batasan penggunaan paket gratis

| Layanan | Batasan yang perlu diperhatikan |
|---|---|
| Vercel Hobby | Memiliki batas penggunaan dan kuota tertentu. |
| Vercel Functions | Memiliki batas durasi eksekusi, ukuran, dan penggunaan sesuai paket. |
| Neon Free | Memiliki batas komputasi, penyimpanan, dan penggunaan database. |
| Penyimpanan file | File lokal pada lingkungan serverless Vercel tidak boleh dianggap sebagai penyimpanan permanen. |
| Database backup | Tetap lakukan backup mandiri secara berkala. |

**Catatan penting untuk foto referensi:** jangan menyimpan file upload permanen hanya pada filesystem backend Vercel. Gunakan layanan object storage terpisah jika fitur upload foto perlu dipertahankan secara permanen.

Jika aplikasi digunakan untuk operasional toko sungguhan, pertimbangkan paket berbayar sesuai kebutuhan traffic, database, dan penyimpanan file.

---

## Pemecahan masalah

| Gejala | Kemungkinan penyebab dan solusi |
|---|---|
| Frontend menampilkan 404 saat membuka `/out` atau `/admin` | Periksa `frontend/vercel.json` dan pastikan rewrite ke `index.html` tersedia. |
| Build frontend gagal | Periksa Root Directory, Build Command `npm run build`, dan Output Directory `dist`. |
| Backend gagal di-deploy | Periksa Root Directory `backend`, konfigurasi deployment Express, dan Runtime Logs. |
| Backend tidak bisa terhubung ke database | Periksa `DATABASE_URL`, `DATABASE_SSL=true`, serta kredensial Neon. |
| Error parameter SSL pada DATABASE_URL | Untuk backend Vercel, hapus bagian query setelah tanda `?` sesuai konfigurasi backend. |
| Origin tidak diizinkan oleh konfigurasi CORS | Periksa `CORS_ORIGINS` dan pastikan domain frontend yang digunakan sudah terdaftar. |
| Login berhasil tetapi dashboard kembali ke halaman utama | Periksa request `/auth/me`, `/dashboard/summary`, cookie `admin_session`, dan Network di browser. |
| Login gagal saat third-party cookies diblokir | Pastikan frontend menggunakan reverse proxy `/api/v1`, bukan URL backend secara langsung. |
| Cookie admin tidak tersimpan | Periksa atribut `Set-Cookie`, domain, path, `Secure`, dan pengiriman request melalui proxy. |
| Fitur AI tidak dapat digunakan | Periksa `AI_PROVIDER`, `AI_SERVICE_URL`, dan `AI_COMPLEXITY_URL`. |
| Domain baru menghasilkan error CORS | Tambahkan domain frontend baru ke `CORS_ORIGINS`, simpan, lalu deploy ulang backend. |
| Foto referensi hilang setelah deployment | Penyimpanan filesystem serverless tidak permanen. Gunakan object storage. |
| Halaman lambat atau request gagal | Periksa Vercel Runtime Logs, Neon, serta status layanan AI. |
| Tabel database tidak ditemukan | Pastikan migration sudah dijalankan pada database Neon yang digunakan backend produksi. |

---

## Kesimpulan

Deployment Aneka Furniture menggunakan Vercel dan Neon dilakukan dengan memisahkan frontend dan backend menjadi dua project Vercel, sedangkan seluruh data aplikasi disimpan di database PostgreSQL Neon.

Frontend berfungsi sebagai tampilan pelanggan dan dashboard admin. Backend menangani REST API, autentikasi, validasi data, dan komunikasi database. Reverse proxy pada frontend memastikan request API melewati domain frontend sehingga autentikasi berbasis cookie dapat berjalan tanpa bergantung pada izin third-party cookies.

Dengan konfigurasi ini, aplikasi Aneka Furniture dapat diakses secara online melalui satu domain frontend, sementara backend dan database tetap berjalan pada layanan terpisah.
