
/**
 * Migration: Create Deliveries Table
 *
 * Fungsi:
 * Menyimpan informasi jadwal dan status pengiriman
 * pesanan Aneka Furniture.
 *
 * Relasi:
 * deliveries.order_id -> orders.id
 *
 * Aturan:
 * Satu pesanan maksimal memiliki satu data pengiriman.
 */

export const up = (pgm) => {
  pgm.sql(`
    CREATE TABLE deliveries (
      id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

      order_id BIGINT NOT NULL,

      scheduled_date DATE NOT NULL,

      delivery_address TEXT NOT NULL,

      delivery_status VARCHAR(30) NOT NULL DEFAULT 'READY_TO_SHIP',

      delivery_notes TEXT,

      delivered_at TIMESTAMPTZ,

      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

      CONSTRAINT deliveries_order_id_fkey
        FOREIGN KEY (order_id)
        REFERENCES orders(id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,

      CONSTRAINT deliveries_order_id_unique
        UNIQUE (order_id),

      CONSTRAINT deliveries_delivery_status_check
        CHECK (
          delivery_status IN (
            'READY_TO_SHIP',
            'IN_TRANSIT',
            'DELIVERED'
          )
        )
    );
  `);

  pgm.sql(`
    CREATE INDEX idx_deliveries_scheduled_date
    ON deliveries(scheduled_date);
  `);

  pgm.sql(`
    CREATE INDEX idx_deliveries_delivery_status
    ON deliveries(delivery_status);
  `);

  pgm.sql(`
    COMMENT ON TABLE deliveries IS
    'Menyimpan jadwal dan status pengiriman pesanan Aneka Furniture';
  `);
};

export const down = (pgm) => {
  pgm.sql(`
    DROP TABLE IF EXISTS deliveries;
  `);
};
