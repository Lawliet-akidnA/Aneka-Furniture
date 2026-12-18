# Status Implementasi — Aneka Furniture

## Selesai

### Backend
- Implementasi autentikasi admin menggunakan JWT dan cookie session.
- Pengelolaan data pelanggan.
- Pengelolaan pesanan.
- Pengelolaan produk.
- Upload dan penghapusan foto referensi.
- Pengelolaan pengiriman.
- Konfirmasi pesanan selesai.
- Dashboard dan ringkasan data.
- Implementasi 6 migration database.

### Frontend
- Halaman login admin dan penjagaan rute.
- Layout responsif menggunakan sidebar dan drawer.
- Dashboard admin.
- Manajemen pelanggan.
- Manajemen pesanan.
- Manajemen produk dan foto referensi.
- Monitoring produksi.
- Manajemen pengiriman.
- Halaman publik berupa profil toko dan progres pesanan.

## Perbaikan Bug

1. Update status produksi dan produk gagal dengan error 500 akibat tipe parameter SQL yang tidak konsisten.
2. Update data pengiriman gagal karena penyebab yang sama.
3. Dashboard selalu mengalami error 500 karena array `overdue_deliveries` divalidasi sebagai angka.
4. Tanggal bertipe `DATE` berisiko bergeser satu hari akibat perbedaan zona waktu Indonesia.

## Perubahan Lain (Struktur Database Tidak Berubah)

- Daftar pengiriman kini menyertakan informasi `completed_at`.
- Backend dapat menyajikan hasil build frontend (`frontend/dist`) dan mengizinkan request dari origin yang sama.
- Frontend menggunakan alamat API relatif `/api/v1` dengan proxy Vite untuk lingkungan development.
- Versi `lucide-react` tidak lagi menggunakan `latest`, sehingga versi dependensi lebih terkontrol.
- Menghapus folder kosong `frontend/src/src`, komponen placeholder, dan folder `dist` lama.

## Deployment Publik

Deployment aplikasi telah dilakukan menggunakan layanan berikut:

- **Frontend:** Vercel.
- **Backend:** Vercel.
- **Database:** Neon PostgreSQL.
- **Repository:** GitHub.

Frontend dan backend dikelola sebagai dua project Vercel yang terpisah, tetapi menggunakan satu repository GitHub.

### Konfigurasi deployment

- Frontend menggunakan React 19, Vite, dan Tailwind CSS.
- Backend menggunakan Node.js dan Express.
- Database menggunakan PostgreSQL pada Neon.
- Backend menggunakan koneksi pooled ke Neon.
- Migration dan pembuatan akun admin dilakukan dari laptop menggunakan koneksi langsung ke Neon.
- Frontend menggunakan reverse proxy `/api/v1` untuk meneruskan request API ke backend.
- Autentikasi cookie admin menggunakan domain frontend agar tidak bergantung pada izin third-party cookies browser.
- Domain frontend utama: `https://aneka-furniture.vercel.app/`.
- Domain backend: `https://aneka-furniturebackend.vercel.app/`.

### Hasil pengujian deployment

- Backend berhasil di-deploy dan health endpoint dapat diakses.
- Frontend berhasil di-deploy dan halaman publik dapat dibuka.
- Login admin berhasil setelah konfigurasi reverse proxy dan cookie diperbaiki.
- Dashboard admin dapat diakses dengan pemblokiran third-party cookies aktif.

## Cara Pengujian dan Batasannya

Pengujian pengembangan dilakukan di lingkungan tanpa akses unduh paket.

### Lingkungan pengujian

**Komponen nyata:**
- PostgreSQL 16.
- Source backend dan frontend proyek.
- React 19.2.
- Tailwind CSS 4.3.
- Zod API v4.
- Browser Chromium.

**Pengganti buatan khusus pengujian (bukan library asli):**
- Express.
- pg.
- cors.
- multer.
- dotenv.
- React Router.
- TanStack Query.
- React Hook Form.
- Resolver Zod.
- Lucide.
- Radix Slot.
- class-variance-authority.
- Runner migration.
- Vite (proses build menggunakan esbuild).

### Skenario yang berhasil diuji

- Login dan logout.
- Menambahkan pelanggan.
- Membuat pesanan.
- Mengubah, menambahkan, dan menghapus produk.
- Mengunggah dan menghapus foto referensi.
- Pengelolaan produksi.
- Pengelolaan pengiriman.
- Konfirmasi pesanan selesai.
- Penolakan aturan bisnis yang tidak sesuai.
- Pengujian tampilan pada lebar layar 320, 390, 768, 1024, dan 1440 piksel tanpa scroll horizontal halaman.

### Batasan pengujian

Pengujian dengan pengganti buatan khusus tidak dapat sepenuhnya menggantikan pengujian menggunakan library asli. Karena itu, hasil pengujian tersebut tidak boleh dianggap sebagai verifikasi penuh terhadap seluruh dependensi produksi.

## Belum Diverifikasi Sepenuhnya

- [ ] `npm run setup`, `npm run migrate`, `npm run build`, dan aplikasi berjalan menggunakan seluruh library asli.
- [ ] `npm run admin:create` secara interaktif menggunakan konfigurasi produksi.
- [ ] Pengujian pada Windows, Safari/iOS, Android, dan perangkat fisik.
- [ ] Masa berlaku sesi admin selama 8 jam.
- [ ] Pembatasan percobaan login.
- [ ] Pengujian menyeluruh seluruh fitur pada lingkungan produksi setelah deployment.
- [ ] Pengujian penyimpanan foto referensi secara permanen menggunakan layanan object storage.

## Di Luar Pekerjaan Ini

- Pengembangan dan penyempurnaan integrasi GenAI masih mengikuti kontrak serta kebutuhan dari AI Engineer.
- Pengembangan penyimpanan foto permanen menggunakan layanan object storage terpisah.
- Pemantauan dan optimasi performa aplikasi untuk penggunaan dengan traffic yang lebih tinggi.
- Pengembangan fitur lanjutan di luar ruang lingkup capstone saat ini.

## Kesimpulan

Pengembangan utama Aneka Furniture telah mencakup backend, frontend, database, autentikasi admin, serta fitur pengelolaan pelanggan, pesanan, produk, produksi, dan pengiriman. Aplikasi juga telah berhasil di-deploy menggunakan Vercel dan Neon sehingga dapat diakses secara online.

Meskipun demikian, masih terdapat beberapa aspek yang perlu diuji lebih lanjut, khususnya penggunaan seluruh library asli, kompatibilitas lintas perangkat, keamanan sesi, serta penyimpanan foto referensi secara permanen.
