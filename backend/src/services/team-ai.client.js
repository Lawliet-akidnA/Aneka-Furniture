import { env } from '../config/env.js';
import {
  createAiHttpError,
  postJsonToAiService,
} from './ai-service.client.js';

/**
 * Nama field permintaan yang diminta layanan tim AI.
 */
const REQUEST_FIELD_NAME = 'teks_pesanan';

/**
 * Memastikan alamat layanan AI sudah dikonfigurasi.
 */
function assertTeamServiceConfigured() {
  if (!env.ai.teamServiceUrl) {
    throw createAiHttpError(
      'Layanan AI belum dikonfigurasi. Isi AI_SERVICE_URL di backend/.env.',
      503,
      'AI_NOT_CONFIGURED',
    );
  }
}

/**
 * Mengirim chat mentah ke layanan AI tim dan mengembalikan JSON mentahnya.
 *
 * @param {string} rawText Chat customer.
 * @returns {Promise<object>} Objek JSON dari layanan AI.
 */
export async function extractOrderFromTeamService(rawText) {
  assertTeamServiceConfigured();

  return postJsonToAiService({
    url: env.ai.teamServiceUrl,
    body: { [REQUEST_FIELD_NAME]: rawText },
    logLabel: 'team-ai',
    timeoutMs: env.ai.teamServiceTimeoutMs,
  });
}
