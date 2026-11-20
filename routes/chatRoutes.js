const express = require('express');
const router = express.Router();
const chatController = require('../controllers/chatController');
const rateLimiter = require('../middlewares/rateLimiter');
const validateChatInput = require('../middlewares/validateChatInput');
const chatGuardrail = require('../middlewares/chatGuardrail');
const { rateLimit } = require('../config/gemini');

// Urutan: batasi request -> validasi input -> guardrail -> controller (Gemini)
router.post('/', rateLimiter(rateLimit), validateChatInput, chatGuardrail, chatController.kirimPesan);

module.exports = router;
