/**
 * Migration: Add Reference Image Storage Key
 *
 * File foto disimpan di direktori privat backend/uploads/reference-images.
 * Database hanya menyimpan storage key yang dibuat oleh server.
 */
export const up = (pgm) => {
  pgm.addColumn('order_items', {
    reference_image_storage_key: {
      type: 'VARCHAR(80)',
      notNull: false,
    },
  });

  pgm.sql(`
    COMMENT ON COLUMN order_items.reference_image_storage_key IS
    'Nama file acak yang dikelola server pada penyimpanan foto referensi privat';
  `);
};

export const down = (pgm) => {
  pgm.dropColumn('order_items', 'reference_image_storage_key');
};
