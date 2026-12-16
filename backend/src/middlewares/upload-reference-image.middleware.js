import multer from 'multer';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 1,
    fields: 0,
    parts: 1,
  },
  fileFilter(req, file, callback) {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      const error = new Error(
        'Format foto harus JPEG, PNG, atau WebP.',
      );
      error.statusCode = 415;
      callback(error);
      return;
    }

    callback(null, true);
  },
});

export const uploadReferenceImage = upload.single('image');
export const MAX_REFERENCE_IMAGE_SIZE_BYTES = MAX_FILE_SIZE;
