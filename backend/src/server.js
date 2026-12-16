import app from './app.js';
import { env } from './config/env.js';
import { closeDatabasePool } from './config/database.js';

const server = app.listen(env.port, () => {
  console.log(`Aneka Furniture API berjalan di http://localhost:${env.port}`);
  console.log(`Health check: http://localhost:${env.port}/api/v1/health`);
  console.log(`Environment: ${env.nodeEnv}`);
});

let isShuttingDown = false;

async function shutdown(signal) {
  if (isShuttingDown) return;
  isShuttingDown = true;

  console.log(`Menerima ${signal}. Menutup server dengan aman...`);

  server.close(async (serverError) => {
    try {
      await closeDatabasePool();
      if (serverError) {
        console.error('Gagal menutup HTTP server:', serverError.message);
        process.exitCode = 1;
      }
    } catch (databaseError) {
      console.error('Gagal menutup koneksi database:', databaseError.message);
      process.exitCode = 1;
    }
  });
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
