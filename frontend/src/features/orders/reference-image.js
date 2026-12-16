import { apiRequest } from '@/services/api.js';

export const IMAGE_HINT = 'JPEG, PNG, atau WebP. Maksimal 5 MB.';
export const IMAGE_ACCEPT = 'image/jpeg,image/png,image/webp';

export function checkImage(file) {
  if (!IMAGE_ACCEPT.split(',').includes(file.type)) return 'Format foto harus JPEG, PNG, atau WebP.';
  if (file.size > 5 * 1024 * 1024) return 'Ukuran foto referensi maksimal 5 MB.';
  return null;
}

export function uploadImage(itemId, file) {
  const body = new FormData();
  body.append('image', file);
  return apiRequest(`/order-items/${itemId}/reference-image`, { method: 'POST', body });
}
