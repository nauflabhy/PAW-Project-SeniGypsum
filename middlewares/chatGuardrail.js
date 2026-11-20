// Guardrail backend: menolak prompt injection dan permintaan di luar domain SEBELUM Gemini dipanggil.
// Penolakan ini tetap berstatus 200 karena berupa jawaban sopan, bukan kesalahan sistem.
const { inspect, cleanHistory } = require('../utils/promptGuard');

const chatGuardrail = (req, res, next) => {
  const { message, history } = req.chatInput;

  const hasil = inspect(message);
  if (hasil.blocked) {
    console.warn(`[GUARDRAIL] Pesan ditolak (${hasil.reason}) dari ${req.ip}`);
    return res.status(200).json({
      success: true,
      data: { reply: hasil.reply, source: 'guardrail', reason: hasil.reason }
    });
  }

  req.chatInput.history = cleanHistory(history);
  next();
};

module.exports = chatGuardrail;
