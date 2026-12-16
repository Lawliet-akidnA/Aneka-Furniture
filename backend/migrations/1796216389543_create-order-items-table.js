
/**
 * Migration: Create Order Items Table
 *
 * Fungsi:
 * Menyimpan spesifikasi setiap produk custom
 * dalam suatu pesanan Aneka Furniture.
 *
 * Relasi:
 * order_items.order_id -> orders.id
 */

export const up = (pgm) => {
  pgm.sql(`
    CREATE TABLE order_items (
      id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

      order_id BIGINT NOT NULL,

      product_name VARCHAR(150) NOT NULL,

      product_description TEXT,

      material_description TEXT,

      length_cm NUMERIC(10,2),

      width_cm NUMERIC(10,2),

      height_cm NUMERIC(10,2),

      quantity INTEGER NOT NULL,

      reference_image_url TEXT,

      reference_image_name VARCHAR(255),

      reference_notes TEXT,

      production_status VARCHAR(30) NOT NULL DEFAULT 'NEW',

      production_notes TEXT,

      production_started_at TIMESTAMPTZ,

      production_completed_at TIMESTAMPTZ,

      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

      CONSTRAINT order_items_order_id_fkey
        FOREIGN KEY (order_id)
        REFERENCES orders(id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,

      CONSTRAINT order_items_quantity_check
        CHECK (quantity >= 1),

      CONSTRAINT order_items_length_cm_check
        CHECK (length_cm >= 0),

      CONSTRAINT order_items_width_cm_check
        CHECK (width_cm >= 0),

      CONSTRAINT order_items_height_cm_check
        CHECK (height_cm >= 0),

      CONSTRAINT order_items_production_status_check
        CHECK (
          production_status IN (
            'NEW',
            'IN_PRODUCTION',
            'READY_TO_SHIP'
          )
        )
    );
  `);

  pgm.sql(`
    CREATE INDEX idx_order_items_order_id
    ON order_items(order_id);
  `);

  pgm.sql(`
    CREATE INDEX idx_order_items_production_status
    ON order_items(production_status);
  `);

  pgm.sql(`
    COMMENT ON TABLE order_items IS
    'Menyimpan spesifikasi produk custom dan status produksinya';
  `);
};

export const down = (pgm) => {
  pgm.sql(`
    DROP TABLE IF EXISTS order_items;
  `);
};
