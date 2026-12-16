
import { readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Menentukan direktori utama Backend.
 */
const scriptDirectory = path.dirname(
  fileURLToPath(import.meta.url),
);

const backendRoot = path.resolve(
  scriptDirectory,
  '..',
);

/**
 * Direktori yang tidak perlu diperiksa.
 */
const ignoredDirectories = new Set([
  'node_modules',
  '.git',
  'coverage',
  'dist',
  'build',
]);

/**
 * Ekstensi JavaScript yang diperiksa.
 */
const javascriptExtensions = new Set([
  '.js',
  '.mjs',
  '.cjs',
]);

/**
 * Mengumpulkan seluruh file JavaScript
 * secara rekursif dari direktori Backend.
 */
function collectJavaScriptFiles(directory) {
  const files = [];

  const entries = readdirSync(directory, {
    withFileTypes: true,
  });

  for (const entry of entries) {
    const fullPath = path.join(
      directory,
      entry.name,
    );

    if (entry.isDirectory()) {
      if (ignoredDirectories.has(entry.name)) {
        continue;
      }

      files.push(
        ...collectJavaScriptFiles(fullPath),
      );

      continue;
    }

    if (!entry.isFile()) {
      continue;
    }

    const extension = path.extname(entry.name).toLowerCase();

    if (javascriptExtensions.has(extension)) {
      files.push(fullPath);
    }
  }

  return files;
}

/**
 * Menjalankan pemeriksaan sintaks pada setiap file.
 */
function runSyntaxCheck(files) {
  let passed = 0;
  let failed = 0;

  console.log('');
  console.log('==========================================');
  console.log(' ANEKA FURNITURE - BACKEND SYNTAX CHECK');
  console.log('==========================================');
  console.log('');

  console.log(
    `Jumlah file JavaScript: ${files.length}`,
  );

  console.log('');

  for (const file of files) {
    const relativePath = path.relative(
      backendRoot,
      file,
    );

    const result = spawnSync(
      process.execPath,
      ['--check', file],
      {
        encoding: 'utf8',
      },
    );

    if (result.error || result.status !== 0) {
      failed++;

      console.error(`[GAGAL] ${relativePath}`);

      if (result.error) {
        console.error(result.error.message);
      }

      if (result.stderr) {
        console.error(result.stderr.trim());
      }

      if (result.stdout) {
        console.error(result.stdout.trim());
      }

      console.log('');
      continue;
    }

    passed++;

    console.log(`[LULUS] ${relativePath}`);
  }

  console.log('');
  console.log('==========================================');
  console.log(' HASIL PEMERIKSAAN');
  console.log('==========================================');
  console.log(`Berhasil : ${passed}`);
  console.log(`Gagal    : ${failed}`);
  console.log(`Total    : ${files.length}`);
  console.log('');

  if (failed > 0) {
    console.error(
      'PEMERIKSAAN GAGAL. Perbaiki file yang ditandai GAGAL.',
    );

    process.exitCode = 1;
    return;
  }

  console.log(
    'SEMUA FILE JAVASCRIPT BERHASIL DIPERIKSA.',
  );
}

/**
 * Menjalankan pemeriksaan.
 */
try {
  const files = collectJavaScriptFiles(
    backendRoot,
  ).sort();

  if (files.length === 0) {
    console.error(
      'Tidak ditemukan file JavaScript untuk diperiksa.',
    );

    process.exitCode = 1;
  } else {
    runSyntaxCheck(files);
  }
} catch (error) {
  console.error(
    'Terjadi kesalahan saat menjalankan pemeriksaan:',
  );

  console.error(error.message);

  process.exitCode = 1;
}
