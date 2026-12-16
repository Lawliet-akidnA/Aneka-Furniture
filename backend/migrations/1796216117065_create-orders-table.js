
/**
 * Migration: Create Orders Table
 *
 * Fungsi:
 * Menyimpan informasi utama pesanan Aneka Furniture.
 *
 * Relasi:
 * orders.customer_id -> customers.id
 */

export const up = (pgm) => {
  pgm.sql(`
    CREATE TABLE orders (
      id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

      order_code VARCHAR(30) NOT NULL,

      customer_id BIGINT NOT NULL,

      order_date DATE NOT NULL,

      target_delivery_date DATE NOT NULL,

      dp_amount NUMERIC(14,2) NOT NULL DEFAULT 0,

      notes TEXT,

      completed_at TIMESTAMPTZ,

      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

      CONSTRAINT orders_order_code_unique
        UNIQUE (order_code),

      CONSTRAINT orders_customer_id_fkey
        FOREIGN KEY (customer_id)
        REFERENCES customers(id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,

      CONSTRAINT orders_dp_amount_nonnegative
        CHECK (dp_amount >= 0),

      CONSTRAINT orders_target_delivery_date_check
        CHECK (target_delivery_date >= order_date)
    );
  `);

  // Index untuk pencarian pesanan berdasarkan pelanggan.
  pgm.sql(`
    CREATE INDEX idx_orders_customer_id
    ON orders(customer_id);
  `);

  // Index untuk penyaringan berdasarkan tanggal pesanan.
  pgm.sql(`
    CREATE INDEX idx_orders_order_date
    ON orders(order_date);
  `);

  // Index untuk kebutuhan monitoring target pengiriman.
  pgm.sql(`
    CREATE INDEX idx_orders_target_delivery_date
    ON orders(target_delivery_date);
  `);

  pgm.sql(`
    COMMENT ON TABLE orders IS
    'Menyimpan informasi utama pesanan Aneka Furniture';
  `);
};

export const down = (pgm) => {
  pgm.sql(`
    DROP TABLE IF EXISTS orders;
  `);
};
