/**
 * Migration: Add Products Catalog Skeleton
 *
 * Fungsi:
 * Menyiapkan kerangka barang pajangan (ready stock) tanpa mengubah
 * alur pesanan custom yang sudah berjalan.
 *
 * Catatan:
 * - Atribut barang pajangan belum final (menunggu data toko), sehingga
 *   atribut tambahan disimpan fleksibel di kolom attributes (JSONB).
 * - Kolom baru pada order_items bernilai default 'CUSTOM' sehingga
 *   data dan kode lama tetap valid.
 */

export const up = (pgm) => {
  pgm.sql(`
    CREATE TABLE products (
      id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

      product_name VARCHAR(150) NOT NULL,

      sku VARCHAR(50),

      price NUMERIC(14,2) NOT NULL,

      stock_quantity INTEGER NOT NULL DEFAULT 0,

      attributes JSONB NOT NULL DEFAULT '{}'::JSONB,

      is_active BOOLEAN NOT NULL DEFAULT TRUE,

      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

      CONSTRAINT products_sku_unique UNIQUE (sku),

      CONSTRAINT products_price_nonnegative CHECK (price >= 0),

      CONSTRAINT products_stock_nonnegative CHECK (stock_quantity >= 0)
    );
  `);

  pgm.sql(`
    COMMENT ON TABLE products IS
    'Katalog barang pajangan (ready stock) Aneka Furniture';
  `);

  pgm.sql(`
    ALTER TABLE order_items
      ADD COLUMN item_type VARCHAR(20) NOT NULL DEFAULT 'CUSTOM',
      ADD COLUMN product_id BIGINT,
      ADD CONSTRAINT order_items_item_type_check
        CHECK (item_type IN ('CUSTOM', 'READY_STOCK')),
      ADD CONSTRAINT order_items_product_id_fkey
        FOREIGN KEY (product_id)
        REFERENCES products(id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT;
  `);

  pgm.sql(`
    CREATE INDEX idx_order_items_product_id
    ON order_items(product_id);
  `);
};

export const down = (pgm) => {
  pgm.sql(`DROP INDEX IF EXISTS idx_order_items_product_id;`);

  pgm.sql(`
    ALTER TABLE order_items
      DROP CONSTRAINT IF EXISTS order_items_product_id_fkey,
      DROP CONSTRAINT IF EXISTS order_items_item_type_check,
      DROP COLUMN IF EXISTS product_id,
      DROP COLUMN IF EXISTS item_type;
  `);

  pgm.sql(`DROP TABLE IF EXISTS products;`);
};
