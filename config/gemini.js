// Konfigurasi integrasi Google Gemini.
// API Key hanya dibaca dari environment variable (file .env) dan TIDAK pernah dikirim ke frontend.
require('dotenv').config();

const num = (value, fallback) => {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
};

const model = process.env.GEMINI_MODEL || 'gemini-3.8-flash';

const isGemini3 = /gemini-3/.test(model);

// Pengaturan "thinking" (berpikir sebelum menjawab). Untuk chatbot toko jawabannya sederhana,
// jadi thinking dibuat sesingkat mungkin agar cepat:
// - Gemini 3.x  : thinkingLevel (default "low"; bisa minimal/low/medium/high lewat GEMINI_THINKING_LEVEL)
// - Gemini 2.5  : thinkingBudget (default 0 untuk flash; bisa diubah lewat GEMINI_THINKING_BUDGET)
// Kosongkan variabelnya di .env jika model yang dipakai menolak pengaturan ini.
const rawLevel = process.env.GEMINI_THINKING_LEVEL;
const thinkingLevel =
  rawLevel !== undefined ? rawLevel.trim() || undefined : isGemini3 ? 'low' : undefined;

const rawBudget = process.env.GEMINI_THINKING_BUDGET;
const thinkingBudget =
  rawBudget !== undefined && rawBudget !== ''
    ? num(rawBudget, undefined)
    : model.includes('2.5-flash') ? 0 : undefined;

module.exports = {
  apiKey: process.env.GEMINI_API_KEY || '',
  model,
  baseUrl: (process.env.GEMINI_BASE_URL || 'https://generativelanguage.googleapis.com/v1beta').replace(/\/+$/, ''),
  timeoutMs: num(process.env.GEMINI_TIMEOUT_MS, 30000),
  maxRetries: num(process.env.GEMINI_MAX_RETRIES, 1),
  retryDelayMs: num(process.env.GEMINI_RETRY_DELAY_MS, 700),

  generation: {
    // Google menyarankan temperature default (1.0) untuk Gemini 3, jadi tidak diatur di sana.
    temperature: isGemini3 ? undefined : 0.3,
    topP: isGemini3 ? undefined : 0.9,
    maxOutputTokens: 2048,
    thinkingLevel,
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
