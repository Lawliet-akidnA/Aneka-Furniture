/**
 * Migration: Create Admin Authentication Tables
 *
 * Fungsi:
 * - Menyimpan akun Admin.
 * - Menyimpan sesi login Admin.
 * - Menyimpan hash token, bukan token aslinya.
 */

export const up = (pgm) => {
  pgm.sql(`
    CREATE TABLE admins (
      id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

      full_name VARCHAR(120) NOT NULL,

      email VARCHAR(254) NOT NULL,

      password_hash TEXT NOT NULL,

      is_active BOOLEAN NOT NULL DEFAULT TRUE,

      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

      CONSTRAINT admins_full_name_not_empty
        CHECK (LENGTH(TRIM(full_name)) > 0),

      CONSTRAINT admins_email_not_empty
        CHECK (LENGTH(TRIM(email)) > 0),

      CONSTRAINT admins_password_hash_not_empty
        CHECK (LENGTH(password_hash) > 0)
    );
  `);

  pgm.sql(`
    CREATE UNIQUE INDEX admins_email_lower_unique
    ON admins (LOWER(email));
  `);

  pgm.sql(`
    CREATE TABLE admin_sessions (
      id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

      admin_id BIGINT NOT NULL,

      token_hash CHAR(64) NOT NULL,

      expires_at TIMESTAMPTZ NOT NULL,

      revoked_at TIMESTAMPTZ,

      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

      CONSTRAINT admin_sessions_admin_id_fkey
        FOREIGN KEY (admin_id)
        REFERENCES admins(id)
        ON UPDATE CASCADE
        ON DELETE CASCADE,

      CONSTRAINT admin_sessions_token_hash_unique
        UNIQUE (token_hash),

      CONSTRAINT admin_sessions_token_hash_format
        CHECK (token_hash ~ '^[a-f0-9]{64}$'),

      CONSTRAINT admin_sessions_expiration_check
        CHECK (expires_at > created_at)
    );
  `);

  pgm.sql(`
    CREATE INDEX idx_admin_sessions_admin_id
    ON admin_sessions(admin_id);
  `);

  pgm.sql(`
    CREATE INDEX idx_admin_sessions_expires_at
    ON admin_sessions(expires_at);
  `);

  pgm.sql(`
    COMMENT ON TABLE admins IS
    'Menyimpan akun pengguna Admin Aneka Furniture';
  `);

  pgm.sql(`
    COMMENT ON TABLE admin_sessions IS
    'Menyimpan sesi autentikasi Admin dengan token yang telah di-hash';
  `);
};

export const down = (pgm) => {
  pgm.sql(`
    DROP TABLE IF EXISTS admin_sessions;
  `);

  pgm.sql(`
    DROP TABLE IF EXISTS admins;
  `);
};