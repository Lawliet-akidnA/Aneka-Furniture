# Authentication API Contract

## Aturan umum

Semua endpoint berada di bawah `/api/v1/auth`. Autentikasi menggunakan cookie `admin_session` dengan atribut `HttpOnly`, `SameSite=Strict`, `Path=/api/v1`, dan `Secure` ketika `NODE_ENV=production`. Masa berlaku sesi saat ini 8 jam. Token mentah tidak dikirim di JSON dan yang disimpan di database adalah hash SHA-256.

## 1. Login Admin

- **Method:** `POST`
- **Path:** `/auth/login`
- **Authentication:** Public
- **Success:** HTTP 200

Request:

```json
{
  "email": "admin@anekafurniture.local",
  "password": "password-rahasia"
}
```

Kedua field wajib. Email dinormalisasi menjadi huruf kecil. Password harus berupa string dan maksimal 128 karakter; validasi kebijakan password berlaku pada proses pembuatan akun Admin melalui script administrasi.

Response:

```json
{
  "success": true,
  "message": "Login Admin berhasil.",
  "data": {
    "admin": {
      "id": "1",
      "full_name": "Admin Toko",
      "email": "admin@anekafurniture.local"
    },
    "expires_at": "2026-12-04T15:00:00.000Z"
  }
}
```

Header `Set-Cookie` memasang `admin_session`. Email/password salah atau akun tidak aktif menghasilkan HTTP 401.

## 2. Identitas Admin aktif

- **Method:** `GET`
- **Path:** `/auth/me`
- **Authentication:** Admin session required
- **Success:** HTTP 200

Response `data.admin` berisi `id`, `full_name`, dan `email`. Sesi tidak valid/kedaluwarsa menghasilkan HTTP 401.

## 3. Logout Admin

- **Method:** `POST`
- **Path:** `/auth/logout`
- **Authentication:** Admin session required
- **Request body:** Tidak diperlukan
- **Success:** HTTP 200

Logout mencabut sesi pada database dan menghapus cookie `admin_session`.

## Pengelolaan akun Admin

Belum ada endpoint registrasi publik. Akun dibuat melalui perintah backend `npm run admin:create`. Password di-hash sebelum disimpan. Tabel autentikasi adalah `admins` dan `admin_sessions`; tidak ada tabel `users` pada implementasi saat ini.
