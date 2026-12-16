# Design System — Aneka Furniture

Versi: 1.0  
Status: baseline visual dikunci untuk implementasi frontend MVP.

## 1. Prinsip desain

1. **Operational first** — informasi pesanan, produksi, pelanggan, dan pengiriman harus mudah dipindai.
2. **Warm and professional** — nuansa ivory dan wood memberi karakter furniture, sedangkan forest green menjaga kesan profesional.
3. **Low visual noise** — hindari tekstur kayu berlebihan, gradient dekoratif, dan terlalu banyak warna aksen.
4. **Responsive** — nyaman pada desktop, tablet, dan ponsel.
5. **Accessible** — label teks tidak boleh digantikan warna atau ikon saja; fokus keyboard dan kontras harus terlihat.

## 2. Color tokens

| Token | Hex | Penggunaan |
|---|---|---|
| `background` | `#F4F3EF` | Latar halaman |
| `surface` | `#FFFFFF` | Card, panel, modal |
| `primary` | `#354B3E` | Tombol utama, link aktif, elemen brand |
| `primary-hover` | `#26372E` | Hover/active tombol utama |
| `wood` | `#85704F` | Aksen kecil, eyebrow, highlight dekoratif |
| `text` | `#252B27` | Teks utama |
| `text-muted` | `#69716B` | Deskripsi dan metadata |
| `border` | `#E7E4DC` | Border, divider, garis tabel |
| `surface-muted` | `#F5F4EF` | Panel sekunder dan field read-only |
| `success-bg` | `#E8F1EA` | Latar status berhasil |
| `success-text` | `#2F6548` | Teks status berhasil |
| `warning-bg` | `#F7EEDB` | Latar status proses/peringatan |
| `warning-text` | `#8A5A16` | Teks status proses/peringatan |
| `info-bg` | `#E8F0F8` | Latar status pengiriman |
| `info-text` | `#315D86` | Teks status pengiriman |
| `danger-bg` | `#F9E8E6` | Latar error/destructive |
| `danger-text` | `#A33B32` | Teks error/destructive |

Status bisnis: `NEW` memakai neutral; `IN_PRODUCTION` dan `IN_PROGRESS` memakai warning; `READY_TO_SHIP` memakai success; `IN_TRANSIT` memakai info; `DELIVERED` memakai success. `READY_TO_SHIP` pada produksi dan pengiriman boleh memakai warna success yang sama, tetapi label dan konteks selalu ditampilkan.

## 3. Typography

- Body: **DM Sans**, fallback `ui-sans-serif, system-ui, sans-serif`.
- Heading: **Manrope**, fallback `ui-sans-serif, system-ui, sans-serif`.
- Ukuran dasar body 14–16 px dengan line-height 1.5–1.65.
- Skala yang dianjurkan: 12, 14, 16, 18, 20, 24, 30, 36 px.
- Judul halaman desktop 28–30 px; judul bagian 18–20 px; isi tabel 13–14 px.
- Angka statistik dan nominal menggunakan angka tabular bila tersedia.

## 4. Spacing, radius, and elevation

- Gunakan skala spacing kelipatan 4 px: 4, 8, 12, 16, 20, 24, 32, 40, 48.
- Radius input dan tombol: 10 px.
- Radius card/panel: 16 px.
- Radius badge: pill.
- Border tipis `1px solid #E7E4DC`.
- Shadow sangat ringan untuk card elevated, dropdown, dan modal; jangan memberi shadow berat pada setiap card.

## 5. Layout and navigation

- Desktop: sidebar sekitar 248 px dan topbar sekitar 72 px.
- Area konten menggunakan padding 24 px (desktop kecil) sampai 32 px (desktop lebar).
- Lebar konten disesuaikan hingga sekitar 1440 px; tabel operasional boleh memakai lebar penuh area konten.
- Sidebar desktop memuat brand dan navigasi: Dashboard, Pelanggan, Pesanan, Produksi, Pengiriman.
- Pada tablet/ponsel, sidebar menjadi drawer; topbar menyediakan kontrol menu.
- Jangan membuat menu untuk role lain karena MVP hanya digunakan Admin Toko.

## 6. Component rules

### Buttons
- Tinggi standar 40–44 px.
- Primary: forest green dengan teks putih.
- Secondary: putih/ivory dengan border.
- Destructive: gunakan hanya untuk aksi penghapusan dan tampilkan konfirmasi untuk aksi penting.
- Sediakan loading dan disabled state; cegah submit ganda.

### Inputs and forms
- Label berada di atas field dan tetap terlihat ketika field terisi.
- Tinggi input standar 44 px.
- Tampilkan helper text dan pesan error dekat field terkait.
- Field wajib ditandai secara jelas.
- Konfirmasi sebelum aksi yang tidak mudah dibatalkan.

### Tables and lists
- Gunakan tabel pada desktop untuk daftar pelanggan, pesanan, produk, dan pengiriman.
- Header tabel memiliki hierarki yang jelas; row height sekitar 48–56 px.
- Pada layar sempit ubah menjadi card/list, bukan memaksa tabel melebar.
- Sediakan pencarian/filter hanya bila endpoint atau kebutuhan UI mendukungnya.

### Status badges
- Selalu tampilkan teks status yang mudah dimengerti.
- Jangan mengandalkan warna saja.
- Gunakan istilah UI Bahasa Indonesia; simpan enum backend apa adanya di lapisan data.

### Feedback
Setiap halaman data wajib memiliki empat kondisi: loading (skeleton/spinner yang proporsional), empty (penjelasan dan CTA relevan), error (pesan yang dapat dipahami dan aksi coba lagi), serta success (toast/feedback setelah aksi).

### Icons
- Gunakan Lucide React.
- Ukuran umum 18–20 px, stroke konsisten.
- Ikon dekoratif tidak menggantikan label tombol penting.

## 7. Responsive breakpoints

- Mobile: kurang dari 640 px — satu kolom, drawer navigation, form satu kolom.
- Tablet: 640–1023 px — konten dua kolom bila sesuai, navigasi drawer/collapsible.
- Desktop: 1024 px ke atas — sidebar tetap dan grid dashboard multi-kolom.
- Dashboard statistic cards: 1 kolom mobile, 2 kolom tablet, 4 kolom desktop bila ruang cukup.

## 8. Accessibility and interaction

- Semua kontrol dapat dioperasikan dengan keyboard.
- Focus ring jelas dan tidak dihapus.
- Setiap input memiliki label terhubung.
- Dialog memiliki judul, deskripsi bila perlu, dan fokus yang terkelola.
- Ikon-only button wajib memiliki accessible name/tooltip.
- Jangan menyampaikan error, status, atau required state hanya melalui warna.
- Hormati `prefers-reduced-motion`; animasi bersifat singkat dan tidak esensial.

## 9. Reference image UX

- Upload hanya satu foto referensi per produk.
- Tampilkan preview thumbnail, nama file, ukuran file, dan aksi ganti/hapus.
- Jelaskan batas 5 MB dan format JPEG, PNG, atau WebP dekat kontrol upload.
- Tampilkan progress/loading serta feedback jika backend menolak file.
- Foto dilayani endpoint API terautentikasi; frontend memakai helper `resolveApiUrl` dan request API dengan cookie sesi.

## 10. Out of scope visual

Tidak menambahkan halaman role pelanggan/tukang, pembayaran online, inventaris, pelacakan kendaraan real-time, atau fitur lain di luar scope MVP tanpa keputusan perubahan scope.
