// Konfigurasi integrasi Google Gemini.
// API Key hanya dibaca dari environment variable (file .env) dan TIDAK pernah dikirim ke frontend.
require('dotenv').config();

const num = (value, fallback) => {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
};

const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

// Model seri 2.5 Flash menghabiskan token untuk "thinking" secara default. Untuk chatbot toko
// yang jawabannya pendek, thinking dimatikan (budget 0) agar cepat & hemat. Bisa diubah lewat
// GEMINI_THINKING_BUDGET; kosongkan nilainya untuk model yang tidak mendukung pengaturan ini.
const rawBudget = process.env.GEMINI_THINKING_BUDGET;
const thinkingBudget =
  rawBudget !== undefined && rawBudget !== ''
    ? num(rawBudget, undefined)
    : model.includes('2.5-flash') ? 0 : undefined;

module.exports = {
  apiKey: process.env.GEMINI_API_KEY || '',
  model,
  baseUrl: (process.env.GEMINI_BASE_URL || 'https://generativelanguage.googleapis.com/v1beta').replace(/\/+$/, ''),
  timeoutMs: num(process.env.GEMINI_TIMEOUT_MS, 20000),
  maxRetries: num(process.env.GEMINI_MAX_RETRIES, 1),
  retryDelayMs: num(process.env.GEMINI_RETRY_DELAY_MS, 700),

  generation: {
    temperature: 0.3,
    topP: 0.9,
    maxOutputTokens: 1024,
    thinkingBudget
  },

  // Batas input chat (divalidasi di middleware validateChatInput)
  maxMessageLength: 300,
  maxHistoryTurns: 6,
  maxHistoryTextLength: 1000,

  // Batas data database yang dimasukkan ke context
  maxProductsInContext: 100,

  // Pembatasan jumlah request per IP agar kuota API tidak habis
  rateLimit: { windowMs: 60 * 1000, max: num(process.env.CHAT_RATE_LIMIT, 20) }
};
