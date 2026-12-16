
/**
 * Migration: Create Customers Table
 *
 * Fungsi:
 * Menyimpan informasi pelanggan Aneka Furniture.
 */

export const up = (pgm) => {
  pgm.sql(`
    CREATE TABLE customers (
      id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

      customer_name VARCHAR(150) NOT NULL,

      phone VARCHAR(30) NOT NULL,

      address TEXT,

      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  pgm.sql(`
    COMMENT ON TABLE customers IS
    'Menyimpan informasi pelanggan Aneka Furniture';
  `);
};

export const down = (pgm) => {
  pgm.sql(`
    DROP TABLE IF EXISTS customers;
  `);
};
