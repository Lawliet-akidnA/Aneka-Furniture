/**
 * Profil toko yang tampil di halaman publik.
 *
 * TODO: ganti nilai bertanda "ISI" dengan data asli Toko Aneka Furniture.
 */
export const STORE_PROFILE = Object.freeze({
  name: 'Aneka Furniture',
  tagline: 'Hadirkan furniture custom yang dirancang sesuai kebutuhan, selera, dan karakter ruangan Anda.',
  about:
    'Aneka Furniture hadir sebagai solusi pembuatan furniture custom yang mengutamakan kebutuhan dan keinginan pelanggan. Kami menyediakan berbagai pilihan furniture yang dapat disesuaikan dari segi ukuran, desain, material, hingga model. Setiap produk dikerjakan dengan penuh perhatian agar menghasilkan furniture yang fungsional, nyaman, dan sesuai dengan harapan Anda.',
  services: [
    { title: 'Desain Sesuai Keinginan', description: 'Bebas menentukan ukuran, model, warna, dan material furniture sesuai kebutuhan serta konsep ruangan Anda..' },
    { title: 'Pengerjaan Berkualitas', description: 'Setiap furniture dikerjakan dengan teliti dan memperhatikan detail untuk menghasilkan produk yang rapi dan fungsional.' },
    { title: 'Proses Transparan', description: 'Pantau perkembangan pesanan Anda dengan mudah sehingga setiap tahap pengerjaan dapat diketahui.' },
  ],
  orderSteps: [
    'Hubungi kami melalui WhatsApp dan sampaikan furniture yang ingin dibuat, termasuk ukuran, desain, dan referensi yang diinginkan.',
    'Kami akan membantu mencatat spesifikasi, material, harga, dan estimasi waktu pengerjaan sebelum pesanan diproses.',
    'Pesanan Anda mulai dikerjakan dan perkembangannya dapat dipantau melalui website Aneka Furniture.',
    'Setelah proses pengerjaan selesai, furniture akan dipersiapkan untuk dikirim hingga sampai ke tangan Anda.'
  ],
  contact: {
    address: 'Jl. Laksamana Malahayati No.50 4, RT.2/RW.4, Pd. Bambu, Kec. Duren Sawit, Kota Jakarta Timur, Daerah Khusus Ibukota Jakarta 13430',
    phone: '08176637006',
    whatsappNumber: '628176637006', // contoh: 6281234567890 (tanpa +, tanpa spasi)
    openingHours: 'Senin–Minggu 08.00–22.00',
  },
});