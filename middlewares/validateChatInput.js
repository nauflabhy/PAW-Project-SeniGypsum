// Validasi & pembersihan input untuk POST /api/chat.
// Hasil yang aman disimpan di req.chatInput = { message, history }.
const cfg = require('../config/gemini');
const { sanitizeText } = require('../utils/promptGuard');

const gagal = (res, message) => res.status(400).json({ success: false, message });

const validateChatInput = (req, res, next) => {
  const body = req.body && typeof req.body === 'object' ? req.body : {};

  if (typeof body.message !== 'string') {
    return gagal(res, 'Pesan wajib diisi dan harus berupa teks.');
  }

  const message = sanitizeText(body.message);
  if (!message) return gagal(res, 'Pesan tidak boleh kosong.');
  if (message.length > cfg.maxMessageLength) {
    return gagal(res, `Pesan terlalu panjang. Maksimal ${cfg.maxMessageLength} karakter.`);
  }

  // Riwayat opsional: [{ role: 'user' | 'model', text: '...' }]
  let history = [];
  if (body.history !== undefined && body.history !== null) {
    if (!Array.isArray(body.history)) return gagal(res, 'Format riwayat percakapan tidak valid.');

    for (const item of body.history.slice(-cfg.maxHistoryTurns)) {
      const role = item && item.role;
      if (!item || (role !== 'user' && role !== 'model') || typeof item.text !== 'string') {
        return gagal(res, 'Format riwayat percakapan tidak valid.');
      }
      const text = sanitizeText(item.text).slice(0, cfg.maxHistoryTextLength);
      if (text) history.push({ role, text });
    }
  }

  req.chatInput = { message, history };
  next();
};

module.exports = validateChatInput;
