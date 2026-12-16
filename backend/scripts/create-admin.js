
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';

import { pool } from '../src/config/database.js';

import {
  createAdmin,
} from '../src/repositories/admin-auth.repository.js';

import {
  hashPassword,
  validateAdminPassword,
} from '../src/utils/password.util.js';

/**
 * Memvalidasi dan menormalisasi email Admin.
 */
function normalizeAdminEmail(email) {
  if (typeof email !== 'string') {
    throw new Error('Email Admin harus berupa teks.');
  }

  const normalizedEmail = email.trim().toLowerCase();

  if (
    normalizedEmail.length === 0 ||
    normalizedEmail.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
  ) {
    throw new Error('Format email Admin tidak valid.');
  }

  return normalizedEmail;
}

/**
 * Membaca password secara tersembunyi.
 *
 * Input tidak ditampilkan ke terminal.
 */
function promptHiddenInput(message) {
  return new Promise((resolve, reject) => {
    if (
      !stdin.isTTY ||
      typeof stdin.setRawMode !== 'function'
    ) {
      reject(
        new Error(
          'Terminal tidak mendukung input password tersembunyi. Jalankan melalui PowerShell atau terminal interaktif.',
        ),
      );

      return;
    }

    let password = '';

    let finished = false;

    function cleanup() {
      stdin.removeListener('data', handleInput);

      stdin.setRawMode(false);

      stdout.write('\n');
    }

    function handleInput(chunk) {
      for (const character of chunk) {
        // Ctrl+C: membatalkan proses.
        if (character === '\u0003') {
          finished = true;
          cleanup();

          reject(new Error('Pembuatan akun Admin dibatalkan.'));

          return;
        }

        // Ctrl+D: membatalkan proses.
        if (character === '\u0004') {
          finished = true;
          cleanup();

          reject(new Error('Input password dibatalkan.'));

          return;
        }

        // Enter: menyelesaikan input.
        if (
          character === '\r' ||
          character === '\n'
        ) {
          finished = true;
          cleanup();

          resolve(password);

          return;
        }

        // Backspace atau Delete.
        if (
          character === '\u007f' ||
          character === '\u0008'
        ) {
          const characters = Array.from(password);

          characters.pop();

          password = characters.join('');

          continue;
        }

        // Abaikan karakter kontrol.
        if (character >= ' ') {
          password += character;
        }
      }
    }

    stdout.write(message);

    stdin.setEncoding('utf8');

    stdin.setRawMode(true);

    stdin.resume();

    stdin.on('data', handleInput);

    // Menghindari variabel tidak digunakan.
    void finished;
  });
}

/**
 * Proses utama pembuatan akun Admin.
 */
async function main() {
  if (!pool) {
    throw new Error(
      'DATABASE_URL belum dikonfigurasi. Periksa file backend/.env.',
    );
  }

  const readline = createInterface({
    input: stdin,
    output: stdout,
  });

  let fullName;
  let email;

  try {
    console.log('');
    console.log('==========================================');
    console.log(' ANEKA FURNITURE - CREATE ADMIN ACCOUNT');
    console.log('==========================================');
    console.log('');

    fullName = (
      await readline.question('Nama lengkap Admin: ')
    ).trim();

    email = normalizeAdminEmail(
      await readline.question('Email Admin: '),
    );
  } finally {
    readline.close();
  }

  if (!fullName) {
    throw new Error('Nama lengkap Admin wajib diisi.');
  }

  if (fullName.length > 120) {
    throw new Error(
      'Nama lengkap Admin maksimal 120 karakter.',
    );
  }

  const password = await promptHiddenInput(
    'Password Admin (minimal 12 karakter): ',
  );

  const passwordConfirmation = await promptHiddenInput(
    'Konfirmasi password Admin: ',
  );

  if (password !== passwordConfirmation) {
    throw new Error(
      'Konfirmasi password tidak sesuai.',
    );
  }

  validateAdminPassword(password);

  console.log('');
  console.log('Sedang membuat hash password...');

  const passwordHash = await hashPassword(password);

  console.log('Menyimpan akun Admin ke database...');

  try {
    const admin = await createAdmin({
      full_name: fullName,
      email,
      password_hash: passwordHash,
    });

    console.log('');
    console.log('==========================================');
    console.log(' AKUN ADMIN BERHASIL DIBUAT');
    console.log('==========================================');
    console.log(`ID    : ${admin.id}`);
    console.log(`Nama  : ${admin.full_name}`);
    console.log(`Email : ${admin.email}`);
    console.log('');
    console.log(
      'Password berhasil disimpan dalam bentuk hash.',
    );
    console.log(
      'Simpan informasi login Admin dengan aman.',
    );
    console.log('');
  } catch (error) {
    if (error.code === '23505') {
      throw new Error(
        'Email tersebut sudah digunakan oleh akun Admin lain.',
      );
    }

    if (error.code === '42P01') {
      throw new Error(
        'Tabel Admin belum tersedia. Jalankan migration terlebih dahulu.',
      );
    }

    throw error;
  }
}

/**
 * Menjalankan script dan menutup koneksi database.
 */
try {
  await main();
} catch (error) {
  console.error('');
  console.error('[CREATE ADMIN FAILED]');
  console.error(error.message);
  console.error('');
  process.exitCode = 1;
} finally {
  if (pool) {
    await pool.end();
  }
}
