
const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || '/api/v1'
).replace(/\/+$/, '');

/**
 * Mengubah URL file API relatif menjadi URL absolut.
 * URL HTTP/HTTPS eksternal dibiarkan apa adanya.
 */
export function resolveApiUrl(path) {
  if (typeof path !== 'string' || !path.trim()) {
    return null;
  }

  const value = path.trim();

  if (/^https?:\/\//i.test(value)) {
    return value;
  }

  if (!value.startsWith('/')) {
    throw new Error('Path resource API harus diawali tanda /.');
  }

  try {
    return new URL(value, new URL(API_BASE_URL, window.location.origin)).toString();
  } catch {
    throw new Error('URL resource API tidak valid.');
  }
}

/**
 * Fungsi utama komunikasi Frontend dengan Backend.
 *
 * Secara default menggunakan credentials: 'include'
 * agar browser mengirim dan menerima HttpOnly Cookie.
 *
 * FormData tidak diberi Content-Type secara manual
 * agar browser dapat menentukan multipart boundary.
 */
export async function apiRequest(path, options = {}) {
  if (typeof path !== 'string' || !path.trim()) {
    throw new Error('Path API harus berupa teks.');
  }

  const normalizedPath = path.startsWith('/')
    ? path
    : `/${path}`;

  const headers = new Headers(options.headers ?? {});

  headers.set('Accept', 'application/json');

  const isFormData =
    typeof FormData !== 'undefined' &&
    options.body instanceof FormData;

  if (
    options.body !== undefined &&
    options.body !== null &&
    !isFormData &&
    !headers.has('Content-Type')
  ) {
    headers.set('Content-Type', 'application/json');
  }

  let response;

  try {
    response = await fetch(
      `${API_BASE_URL}${normalizedPath}`,
      {
        ...options,
        credentials: options.credentials ?? 'include',
        headers,
      },
    );
  } catch (cause) {
    const error = new Error(
      'Tidak dapat terhubung ke Backend. Periksa server dan konfigurasi koneksi API.',
    );

    error.cause = cause;

    throw error;
  }

  let payload = null;

  if (response.status !== 204) {
    const responseText = await response.text();

    if (responseText) {
      try {
        payload = JSON.parse(responseText);
      } catch {
        payload = {
          message:
            responseText.length <= 300
              ? responseText
              : 'Server mengembalikan respons yang tidak valid.',
        };
      }
    }
  }

  if (!response.ok) {
    const error = new Error(
      payload?.message ??
        `Request gagal dengan status ${response.status}.`,
    );

    error.status = response.status;
    error.code = payload?.code ?? null;
    error.payload = payload;

    throw error;
  }

  return payload;
}

/**
 * Memeriksa kesehatan Backend.
 */
export function getApiHealth() {
  return apiRequest('/health');
}

/**
 * Login Admin.
 *
 * Browser akan menerima cookie admin_session
 * dari respons Backend.
 */
export function loginAdmin(credentials) {
  return apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials),
  });
}

/**
 * Mengambil identitas Admin yang sedang login.
 */
export function getCurrentAdmin() {
  return apiRequest('/auth/me');
}

/**
 * Logout Admin dan mencabut sesi.
 */
export function logoutAdmin() {
  return apiRequest('/auth/logout', {
    method: 'POST',
  });
}
