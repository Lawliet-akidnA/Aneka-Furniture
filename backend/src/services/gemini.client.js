import { env } from '../config/env.js';
import { fetchWithRetry } from '../utils/http-retry.js';

/**
 * Membuat HTTP error untuk middleware Error Handler.
 */
function createHttpError(message, statusCode, code) {
  const error = new Error(message);

  error.statusCode = statusCode;
  error.code = code;

  return error;
}

/**
 * Memastikan fitur AI sudah dikonfigurasi.
 */
function assertGeminiConfigured() {
  if (!env.gemini.apiKey) {
    throw createHttpError(
      'Fitur AI belum dikonfigurasi. Isi GEMINI_API_KEY di backend/.env.',
      503,
      'AI_NOT_CONFIGURED',
    );
  }
}

/**
 * Mengambil teks jawaban dari respons generateContent.
 */
function extractResponseText(payload) {
  const parts = payload?.candidates?.[0]?.content?.parts;

  if (!Array.isArray(parts)) {
    return null;
  }

  const text = parts
    .map((part) => part?.text ?? '')
    .join('')
    .trim();

  return text || null;
}

/**
 * Meminta Gemini menghasilkan JSON sesuai skema.
 *
 * @param {object} options
 * @param {string} options.systemInstruction Aturan untuk model.
 * @param {string} options.userText Teks yang diproses (dianggap data).
 * @param {object} options.responseSchema Skema JSON respons.
 * @returns {Promise<object>} Objek JSON hasil model.
 */
export async function generateStructuredJson({
  systemInstruction,
  userText,
  responseSchema,
}) {
  assertGeminiConfigured();

  const url = `${env.gemini.baseUrl}/models/${encodeURIComponent(env.gemini.model)}:generateContent`;

  let response;

  try {
    response = await fetchWithRetry(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': env.gemini.apiKey,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemInstruction }] },
        contents: [{ role: 'user', parts: [{ text: userText }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema,
          temperature: 0.2,
        },
      }),
    }, { timeoutMs: env.gemini.timeoutMs });
  } catch (cause) {
    const isTimeout = cause?.name === 'TimeoutError';

    console.error('[gemini] Request failed:', cause?.name, cause?.message);

    throw createHttpError(
      isTimeout
        ? 'Layanan AI terlalu lama merespons. Coba lagi.'
        : 'Layanan AI tidak dapat dihubungi. Coba lagi.',
      502,
      'AI_UNREACHABLE',
    );
  }

  if (!response.ok) {
    console.error('[gemini] HTTP', response.status);

    if (response.status === 429 || response.status === 503) {
      throw createHttpError(
        'Layanan AI sedang sibuk. Tunggu beberapa saat lalu coba lagi.',
        503,
        'AI_BUSY',
      );
    }

    throw createHttpError(
      'Layanan AI menolak permintaan. Periksa kunci dan model Gemini.',
      502,
      'AI_REQUEST_REJECTED',
    );
  }

  const text = extractResponseText(await response.json());

  if (!text) {
    throw createHttpError(
      'Layanan AI tidak mengembalikan hasil. Coba lagi.',
      502,
      'AI_EMPTY_RESPONSE',
    );
  }

  try {
    return JSON.parse(text);
  } catch {
    throw createHttpError(
      'Hasil layanan AI tidak berformat JSON yang valid. Coba lagi.',
      502,
      'AI_INVALID_JSON',
    );
  }
}
