# Frontend — Aneka Furniture

Cara memasang dan menjalankan ada di `../README.md`. Aturan visual ada di `DESIGN-SYSTEM.md`.

```text
src/
├── app/          # router, provider, query client
├── components/   # ui (tombol, form, dialog, tabel/kartu) dan feedback
├── features/     # auth, dashboard, customers, orders, production, deliveries
├── layouts/      # layout Admin + penjaga rute
├── services/     # api.js (fetch) dan queries.js (TanStack Query)
└── lib/          # formatter dan utilitas
```

- Sesi login memakai cookie HttpOnly; tidak ada token di browser storage.
- Aturan bisnis tetap divalidasi oleh backend.

## Struktur halaman

| Alamat | Akses | Isi |
|---|---|---|
| `/` | Publik | Profil toko (isi di `src/config/store-profile.js`) |
| `/progres` | Publik, hanya baca | Progres pesanan; nama pelanggan disamarkan |
| `/out` | Tidak ditautkan dari tampilan pelanggan | Login admin (alamat diatur di `src/config/routes.js`) |
| `/admin/*` | Wajib login admin | Dashboard, pelanggan, pesanan, produksi, pengiriman |

Halaman publik memakai endpoint `GET /api/v1/public/overview` yang tidak memuat nomor telepon, alamat, nominal DP, catatan, maupun foto referensi.

## Isi pesanan otomatis dari chat (AI)

Di `/admin/orders/new`, admin menempel chat mentah customer lalu menekan **Susun dengan AI**.
Backend memanggil Gemini (`POST /api/v1/orders/parse`), hasilnya mengisi form beserta daftar
peringatan. Draf **tidak disimpan** sampai admin menekan **Simpan pesanan**.

Penyedia AI dipilih lewat `AI_PROVIDER` di `backend/.env`:

- `team`: backend memanggil layanan AI tim (isi `AI_SERVICE_URL`). Hasilnya diterjemahkan backend ke format draf pesanan.
- `gemini`: backend memanggil Gemini langsung (isi `GEMINI_API_KEY`).

Jika layanan AI membalas sibuk (429/503), backend mencoba ulang otomatis sampai 3 kali. Kunci tidak pernah dikirim ke frontend.

## Catatan keamanan saat deploy

- Jalankan backend dengan `NODE_ENV=production` dan pasang HTTPS di depannya.
- Isi `TRUST_PROXY_HOPS` di `backend/.env` sesuai jumlah proxy di depan server (0 jika tanpa proxy).
- Backend memakai header keamanan (`helmet`) dan pembatas permintaan untuk `/api/v1/public` dan `/api/v1/orders/parse`.
- Pembatas disimpan di memori proses; pakai penyimpanan bersama jika server dijalankan lebih dari satu instance.

## Estimasi kompleksitas (eksperimen)

Di halaman detail pesanan, tiap barang punya panel **Estimasi kompleksitas**. Admin memilih kategori produk, tipe, bahan kayu, finishing, segmen pelanggan, jumlah panel, revisi desain, dan perakitan; ukuran, jumlah, dan tenggat diambil dari data pesanan. Backend memanggil layanan prediksi tim AI (`AI_COMPLEXITY_URL`) dan menyimpan isian serta hasilnya di kolom JSON `order_items.ml_inputs` dan `order_items.ml_prediction`.

Model dilatih pada data **sintetis** (`order_complexity_dataset.csv`), sehingga hasilnya hanya gambaran dan selalu diberi tanda "Eksperimen". Daftar pilihan dan rentang data latih ada di `backend/src/services/complexity.constants.js`.

## Mesin pencari (SEO)

- Hanya beranda (`/`) yang boleh diindeks Google.
- `/progres`, `/admin`, `/out`, dan halaman 404 diberi penanda `noindex` (meta robots di frontend; untuk `/progres` dan `/admin` ditambah header `X-Robots-Tag` dari backend). Halamannya tetap bisa dibuka siapa saja yang memiliki alamatnya.
- Jangan menulis alamat login di `robots.txt`, karena file itu terbuka untuk umum.
