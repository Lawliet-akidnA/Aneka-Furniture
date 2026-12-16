import { randomUUID } from 'node:crypto';
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const backendRoot = path.resolve(currentDirectory, '../..');
const storageDirectory = path.join(
  backendRoot,
  'uploads',
  'reference-images',
);

const IMAGE_TYPES = {
  'image/jpeg': {
    extension: '.jpg',
    matches(buffer) {
      return buffer.length >= 3
        && buffer[0] === 0xff
        && buffer[1] === 0xd8
        && buffer[2] === 0xff;
    },
  },
  'image/png': {
    extension: '.png',
    matches(buffer) {
      return buffer.length >= 8
        && buffer.subarray(0, 8).equals(
          Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
        );
    },
  },
  'image/webp': {
    extension: '.webp',
    matches(buffer) {
      return buffer.length >= 12
        && buffer.toString('ascii', 0, 4) === 'RIFF'
        && buffer.toString('ascii', 8, 12) === 'WEBP';
    },
  },
};

const STORAGE_KEY_PATTERN = /^[0-9a-f-]{36}\.(jpg|png|webp)$/i;

function createHttpError(message, statusCode) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function getStoragePath(storageKey) {
  if (
    typeof storageKey !== 'string' ||
    !STORAGE_KEY_PATTERN.test(storageKey)
  ) {
    throw createHttpError('Kunci penyimpanan foto tidak valid.', 400);
  }

  return path.join(storageDirectory, storageKey);
}

function sanitizeOriginalName(originalName, extension) {
  const baseName = path
    .basename(String(originalName ?? '').replaceAll('\\', '/'))
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .trim()
    .slice(0, 240);

  return baseName || `reference-image${extension}`;
}

/**
 * Validasi signature file dilakukan setelah Multer membaca buffer.
 * MIME dari browser saja tidak dipercaya.
 */
export async function saveReferenceImage(file) {
  if (!file || !Buffer.isBuffer(file.buffer) || file.buffer.length === 0) {
    throw createHttpError('Berkas foto referensi wajib disertakan.', 400);
  }

  const imageType = IMAGE_TYPES[file.mimetype];

  if (!imageType || !imageType.matches(file.buffer)) {
    throw createHttpError(
      'Isi berkas tidak sesuai dengan gambar JPEG, PNG, atau WebP yang diperbolehkan.',
      415,
    );
  }

  const storageKey = `${randomUUID()}${imageType.extension}`;
  const originalName = sanitizeOriginalName(
    file.originalname,
    imageType.extension,
  );

  await mkdir(storageDirectory, { recursive: true });
  await writeFile(getStoragePath(storageKey), file.buffer, {
    flag: 'wx',
    mode: 0o600,
  });

  return {
    storageKey,
    originalName,
    mimeType: file.mimetype,
    size: file.buffer.length,
  };
}

export async function readReferenceImage(storageKey) {
  return readFile(getStoragePath(storageKey));
}

export async function deleteReferenceImage(storageKey) {
  if (!storageKey) {
    return;
  }

  try {
    await unlink(getStoragePath(storageKey));
  } catch (error) {
    if (error.code !== 'ENOENT') {
      throw error;
    }
  }
}

export function getReferenceImageContentType(storageKey) {
  const extension = path.extname(getStoragePath(storageKey)).toLowerCase();

  const contentTypes = {
    '.jpg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
  };

  return contentTypes[extension];
}
