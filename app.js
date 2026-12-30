require('dotenv').config();

const express = require('express');
const path = require('path');
const appConfig = require('./config/app');
const { formatRupiah } = require('./utils/formatter');
const db = require('./config/database');
const loggerMiddleware = require('./middlewares/logger');
const errorHandler = require('./middlewares/errorHandler');
const apiRoutes = require('./routes/apiRoutes');
const chatRoutes = require('./routes/chatRoutes');
const monitorRoutes = require('./routes/monitorRoutes');
const geminiService = require('./services/geminiService');
const telegramBot = require('./services/telegramBot');
const telegramService = require('./services/telegramService');
const geminiConfig = require('./config/gemini');
const viewRoutes = require('./routes/viewRoutes');

const app = express();
const PORT = appConfig.port; // Port dibaca dari config/app.js (bisa diubah lewat env PORT)

// 1. Konfigurasi View Engine EJS
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Data bersama yang bisa dipakai langsung di semua template EJS
app.locals.shop = appConfig.shopMetaData;
app.locals.formatRupiah = formatRupiah;

// 2. Memasang Global Middleware Logger
app.use(loggerMiddleware);

// Middleware bawaan untuk memparsing data JSON & URL-encoded
app.use(express.json({ limit: '20kb' })); // batas ukuran body, melindungi endpoint chat
app.use(express.urlencoded({ extended: true }));

// 3. Registrasi Routing / Endpoint
app.use('/', monitorRoutes);      // /health, /ready, /api/metrics
app.use('/', viewRoutes);         // Route halaman (frontend)
app.use('/api/chat', chatRoutes);  // AI Assistant (Gemini)
app.use('/api', apiRoutes);       // Route khusus API

// Endpoint /api yang tidak dikenal -> 404 dalam bentuk JSON
app.use('/api', (req, res) => {
    res.status(404).json({ status: 'error', message: 'Endpoint API tidak ditemukan.' });
});

// Error handler harus dipasang paling akhir
app.use(errorHandler);

// 4. Menjalankan Server
const start = () => app.listen(PORT, async (error) => {
    // Express 5 meneruskan error listen (mis. port sudah dipakai) ke callback ini
    if (error) {
        console.error(`❌ Server gagal dijalankan: ${error.message}`);
        process.exit(1);
    }
    console.log(`====================================================`);
    console.log(`🚀 Server berhasil dijalankan!`);
    console.log(`💻 Frontend URL : http://localhost:${PORT}`);
    console.log(`💬 Halaman Chat : http://localhost:${PORT}/bantuan`);
    console.log(`🌐 API Status   : http://localhost:${PORT}/api/status`);
    console.log(`📦 API Produk   : http://localhost:${PORT}/api/produk`);
    console.log(`🛠️  Kelola Produk : http://localhost:${PORT}/produk`);
    console.log(`🤖 Gemini AI    : ${geminiService.isConfigured() ? `API key terisi (model ${geminiConfig.model})` : 'GEMINI_API_KEY belum diisi di .env'}`);
    try {
        const cfg = await db.testConnection();
        console.log(`🗄️  Database      : terhubung (${cfg.user}@${cfg.host}:${cfg.port}/${cfg.database})`);
    } catch (err) {
        console.log(`❌ Database      : GAGAL terhubung - ${err.message}`);
        console.log(`   Cek file .env lalu jalankan: npm run db:setup`);
    }
    console.log(`✈️  Telegram Bot  : ${telegramService.isConfigured() ? 'long polling aktif' : 'TELEGRAM_BOT_TOKEN belum diisi di .env'}`);
    console.log(`====================================================`);
    telegramBot.startPolling(); // hanya satu proses polling per server
});

// Server hanya dijalankan jika file ini dieksekusi langsung (node app.js).
// Saat di-require oleh pengujian otomatis, app diekspor tanpa membuka port.
if (require.main === module) start();

module.exports = app;
