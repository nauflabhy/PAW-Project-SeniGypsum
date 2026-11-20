// Controller chat: hanya menerima request (yang sudah divalidasi middleware),
// memanggil service Gemini, dan mengembalikan response JSON.
const geminiService = require('../services/geminiService');
const asyncHandler = require('../utils/asyncHandler');

const chatController = {
  // POST /api/chat
  kirimPesan: asyncHandler(async (req, res) => {
    const { message, history } = req.chatInput;

    try {
      const { reply, source } = await geminiService.generateReply(message, history);
      res.status(200).json({ success: true, data: { reply, source } });
    } catch (err) {
      if (!(err instanceof geminiService.GeminiError)) throw err; // error lain -> errorHandler

      // Detail teknis hanya di log server; pengguna hanya melihat pesan yang aman.
      console.error(`[GEMINI:${err.code}] ${err.message}`);
      res.status(err.status).json({ success: false, message: err.publicMessage });
    }
  })
};

module.exports = chatController;
