
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { env } from './config/env.js';

import healthRoutes from './routes/health.routes.js';
import adminAuthRoutes from './routes/admin-auth.routes.js';
import dashboardRoutes from './routes/dashboard.routes.js';
import publicRoutes from './routes/public.routes.js';
import { publicRateLimit } from './middlewares/rate-limit.middleware.js';

import customersRoutes from './routes/customers.routes.js';
import ordersRoutes from './routes/orders.routes.js';
import orderItemsRoutes from './routes/order-items.routes.js';
import complexityRoutes from './routes/complexity.routes.js';
import deliveriesRoutes from './routes/deliveries.routes.js';

import {
  authenticateAdminMiddleware,
} from './middlewares/authenticate-admin.middleware.js';

import {
  notFoundHandler,
} from './middlewares/not-found.middleware.js';

import {
  errorHandler,
} from './middlewares/error-handler.middleware.js';

const app = express();

app.disable('x-powered-by');

/**
 * Alamat IP klien yang benar bergantung pada jumlah proxy tepercaya.
 * Lihat TRUST_PROXY_HOPS pada .env.example.
 */
app.set('trust proxy', env.trustProxyHops);

/**
 * Header keamanan HTTP.
 *
 * Content-Security-Policy menyesuaikan frontend: skrip hanya dari server
 * sendiri, font dari Google Fonts, dan gambar dari server sendiri
 * (termasuk data:/blob: untuk pratinjau foto referensi).
 */
app.use(
  helmet({
    contentSecurityPolicy: {
      useDefaults: false,
      directives: {
        'default-src': ["'self'"],
        'script-src': ["'self'"],
        'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        'font-src': ["'self'", 'https://fonts.gstatic.com'],
        'img-src': ["'self'", 'data:', 'blob:'],
        'connect-src': ["'self'"],
        'object-src': ["'none'"],
        'base-uri': ["'self'"],
        'form-action': ["'self'"],
        'frame-ancestors': ["'none'"],
      },
    },
    // Mengizinkan gambar dimuat dari subdomain/port lain pada situs yang sama.
    crossOriginResourcePolicy: { policy: 'same-site' },
  }),
);

/**
 * CORS Configuration
 *
 * Request dengan Origin hanya diperbolehkan
 * jika tercantum dalam CORS_ORIGINS.
 *
 * credentials: true diperlukan agar browser
 * dapat mengirim HttpOnly Cookie ke backend.
 */
app.use(
  cors((req, done) => {
    const origin = req.headers.origin;

    // Origin yang sama dengan server (mode satu port) selalu diizinkan.
    const sameOrigin =
      origin === `${req.protocol}://${req.headers.host}`;

    if (!origin || sameOrigin || env.corsOrigins.includes(origin)) {
      return done(null, {
        origin: true,
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization'],
      });
    }

    const error = new Error(
      'Origin tidak diizinkan oleh konfigurasi CORS.',
    );

    error.statusCode = 403;
    error.code = 'CORS_ORIGIN_NOT_ALLOWED';

    return done(error);
  }),
);

/**
 * Request Body Parser
 */
app.use(
  express.json({
    limit: '1mb',
  }),
);

app.use(
  express.urlencoded({
    extended: true,
    limit: '1mb',
  }),
);

/**
 * Frontend hasil build (frontend/dist), jika tersedia, disajikan oleh
 * server yang sama sehingga cukup menjalankan satu proses.
 */
const frontendDist = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../frontend/dist',
);
const hasFrontend = existsSync(path.join(frontendDist, 'index.html'));

if (hasFrontend) {
  app.use(express.static(frontendDist));
} else {
  app.get('/', (req, res) => {
    return res.status(200).json({
      success: true,
      message: 'Aneka Furniture API. Gunakan prefix /api/v1/.',
      data: {
        health: '/api/v1/health',
      },
    });
  });
}

/**
 * Endpoint Publik
 *
 * Health check dan login dapat diakses
 * tanpa autentikasi.
 */
app.use('/api/v1/health', healthRoutes);

app.use('/api/v1/auth', adminAuthRoutes);

/**
 * Endpoint publik read-only untuk halaman pelanggan.
 * Harus didaftarkan SEBELUM guard autentikasi Admin.
 */
app.use('/api/v1/public', publicRateLimit, publicRoutes);

/**
 * Admin Authentication Guard
 *
 * Seluruh API bisnis yang didaftarkan setelah
 * middleware ini harus memiliki sesi Admin valid.
 */
app.use(
  '/api/v1',
  authenticateAdminMiddleware,
);

/**
 * Protected API Routes
 *
 * Seluruh endpoint bisnis membutuhkan login Admin.
 */
app.use('/api/v1/dashboard', dashboardRoutes);

app.use('/api/v1/customers', customersRoutes);

app.use('/api/v1/orders', ordersRoutes);

app.use('/api/v1', complexityRoutes);

app.use('/api/v1', orderItemsRoutes);

app.use('/api/v1/deliveries', deliveriesRoutes);

/**
 * Halaman yang tidak boleh diindeks mesin pencari. Alamat login admin
 * ditangani di frontend (meta robots), bukan di sini.
 */
const NOINDEX_PATH_PREFIXES = Object.freeze(['/progres', '/admin']);

/**
 * Rute halaman SPA (misalnya /orders/5) dikembalikan ke index.html.
 */
if (hasFrontend) {
  app.use((req, res, next) => {
    if (
      req.method !== 'GET' ||
      req.path.startsWith('/api/') ||
      !req.accepts('html')
    ) {
      return next();
    }

    if (NOINDEX_PATH_PREFIXES.some((prefix) => req.path.startsWith(prefix))) {
      res.set('X-Robots-Tag', 'noindex, nofollow');
    }

    return res.sendFile('index.html', { root: frontendDist });
  });
}

/**
 * Not Found Handler
 */
app.use(notFoundHandler);

/**
 * Global Error Handler
 */
app.use(errorHandler);

export default app;
