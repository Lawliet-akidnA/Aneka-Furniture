# Status Implementasi — Aneka Furniture

## Selesai

- Backend: autentikasi, pelanggan, pesanan, produk, foto referensi, pengiriman, konfirmasi selesai, dashboard, 6 migration.
- Frontend: login dan penjagaan rute, layout responsif (sidebar/drawer), dashboard, pelanggan, pesanan, produk dan foto, monitoring produksi, pengiriman.

## Perbaikan bug

1. Update status produksi/produk gagal (error 500, tipe parameter SQL tidak konsisten).
2. Update pengiriman gagal karena sebab yang sama.
3. Dashboard selalu error 500: array `overdue_deliveries` divalidasi sebagai angka.
4. Tanggal (`DATE`) berisiko bergeser satu hari di zona waktu Indonesia.

## Perubahan lain (struktur database tidak berubah)

- Daftar pengiriman kini menyertakan `completed_at`.
- Backend dapat menyajikan `frontend/dist`; request dari origin yang sama diizinkan.
- Frontend memakai `/api/v1` relatif dengan proxy Vite.
- Versi `lucide-react` tidak lagi `latest`.
- Dihapus: folder kosong `frontend/src/src`, komponen placeholder, dan `dist` lama.

## Cara pengujian dan batasannya

Diuji di lingkungan tanpa akses unduh paket:

- Nyata: PostgreSQL 16, source backend dan frontend proyek, React 19.2, Tailwind 4.3, Zod (API v4), browser Chromium.
- **Pengganti buatan khusus uji (bukan library asli):** express, pg, cors, multer, dotenv, React Router, TanStack Query, React Hook Form, resolver Zod, Lucide, Radix Slot, class-variance-authority, runner migration, dan Vite (build memakai esbuild).
- Skenario lolos: login/logout, tambah pelanggan, buat pesanan, ubah/tambah/hapus produk, unggah/hapus foto, produksi, pengiriman, konfirmasi selesai, penolakan aturan bisnis; lebar layar 320, 390, 768, 1024, 1440 px tanpa scroll horizontal halaman.

## Belum diverifikasi

- [ ] `npm run setup`, `npm run migrate`, `npm run build`, dan aplikasi berjalan dengan library asli.
- [ ] `npm run admin:create` secara interaktif.
- [ ] Windows, Safari/iOS, Android, dan perangkat fisik.
- [ ] Session expiry 8 jam dan pembatasan percobaan login.

## Di luar pekerjaan ini

- Integrasi GenAI (menunggu kontrak AI Engineer).
- Deployment publik (hosting belum dipilih).
