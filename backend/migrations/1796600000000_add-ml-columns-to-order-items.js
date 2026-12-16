/**
 * Migration: Add ML Columns To Order Items
 *
 * Fungsi:
 * Menambahkan dua kolom JSONB opsional untuk fitur estimasi kompleksitas
 * (model simulasi tim AI) tanpa mengubah kolom maupun data yang sudah ada.
 *
 * - ml_inputs     : isian tambahan yang dibutuhkan model (kategori produk,
 *                   bahan, finishing, jumlah panel, dan sebagainya).
 * - ml_prediction : hasil prediksi terakhir (kelas, peluang, waktu, peringatan).
 *
 * Kedua kolom boleh kosong sehingga seluruh pesanan lama tetap valid.
 */

export const up = (pgm) => {
  pgm.sql(`
    ALTER TABLE order_items
      ADD COLUMN ml_inputs JSONB,
      ADD COLUMN ml_prediction JSONB;
  `);

  pgm.sql(`
    COMMENT ON COLUMN order_items.ml_inputs IS
    'Isian tambahan untuk model estimasi kompleksitas (opsional)';
  `);

  pgm.sql(`
    COMMENT ON COLUMN order_items.ml_prediction IS
    'Hasil prediksi kompleksitas terakhir dari model simulasi (opsional)';
  `);
};

export const down = (pgm) => {
  pgm.sql(`
    ALTER TABLE order_items
      DROP COLUMN IF EXISTS ml_prediction,
      DROP COLUMN IF EXISTS ml_inputs;
  `);
};
