/**
 * Kosakata dan rentang yang dikenali model estimasi kompleksitas.
 *
 * Sumber: order_complexity_dataset.csv (dataset SINTETIS tim DS).
 * Nilai di luar daftar ini tidak dikenali model, sehingga ditolak.
 */

export const COMPLEXITY_CLASSES = Object.freeze(['Rendah', 'Sedang', 'Tinggi']);

export const CUSTOMER_SEGMENTS = Object.freeze([
  'Rumah Tangga',
  'Kantor',
  'Institusi',
  'Hotel',
  'Restaurant',
]);

/**
 * Kategori produk beserta tipe produk yang valid untuk tiap kategori.
 */
export const PRODUCT_CATALOG = Object.freeze({
  Meja: Object.freeze(['Meja Kerja', 'Meja Kopi', 'Meja Makan', 'Meja Panjang']),
  Kursi: Object.freeze(['Kursi Kerja', 'Kursi Makan', 'Kursi Susun', 'Kursi Taman']),
  Lemari: Object.freeze(['Lemari Buku', 'Lemari Dapur', 'Lemari Pakaian', 'Lemari TV']),
  Rak: Object.freeze(['Rak Buku', 'Rak Dinding', 'Rak Display', 'Rak Pakaian']),
  'Tempat Tidur': Object.freeze(['Kasur Queen', 'Kasur Single', 'Set Kamar']),
  'Komponen Custom': Object.freeze(['Kusen', 'Meja Resepsion', 'Panel Partisi']),
});

export const MATERIAL_TYPES = Object.freeze([
  'Jati Mas',
  'Jati Belanda',
  'Mahogany',
  'Sono',
  'Trembesi',
  'Multiple/Engel',
]);

export const FINISHING_LEVELS = Object.freeze([
  'Natural',
  'Cat',
  'Kalis/Lapis',
  'Ukiran/Ornamen',
]);

/**
 * Rentang nilai pada data latih. Nilai di luar rentang tetap boleh dikirim,
 * tetapi hasilnya diberi peringatan karena model belum pernah melihatnya.
 */
export const TRAINING_RANGES = Object.freeze({
  length_cm: Object.freeze({ min: 60.1, max: 240, label: 'Panjang' }),
  width_cm: Object.freeze({ min: 40, max: 120, label: 'Lebar' }),
  height_cm: Object.freeze({ min: 30, max: 210, label: 'Tinggi' }),
  panel_count: Object.freeze({ min: 3, max: 26, label: 'Jumlah panel' }),
  quantity: Object.freeze({ min: 1, max: 20, label: 'Jumlah barang' }),
  design_revision: Object.freeze({ min: 0, max: 5, label: 'Revisi desain' }),
  delivery_deadline_days: Object.freeze({ min: 3, max: 60, label: 'Tenggat (hari)' }),
});

/**
 * Batas isian yang diterima backend (lebih longgar dari data latih).
 */
export const INPUT_LIMITS = Object.freeze({
  panel_count: Object.freeze({ min: 1, max: 100 }),
  design_revision: Object.freeze({ min: 0, max: 20 }),
});

export const PREDICTION_SOURCE = 'model-simulasi';

export const PREDICTION_DISCLAIMER =
  'Estimasi dari model simulasi (dilatih pada data buatan, belum diverifikasi dengan data nyata toko). Gunakan hanya sebagai gambaran.';
