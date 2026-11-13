require('dotenv').config();

const express = require('express');
const path = require('path');
const appConfig = require('./config/appConfig');
const { formatRupiah } = require('./utils/formatter');
const db = require('./config/database');
const loggerMiddleware = require('./middlewares/logger');
const errorHandler = require('./middlewares/errorHandler');
const apiRoutes = require('./routes/apiRoutes');
const viewRoutes = require('./routes/viewRoutes');

const app = express();
const PORT = appConfig.port; // Port dibaca dari config/appConfig.js (bisa diubah lewat env PORT)

// 1. Konfigurasi View Engine EJS
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Data bersama yang bisa dipakai langsung di semua template EJS
app.locals.shop = appConfig.shopMetaData;
app.locals.formatRupiah = formatRupiah;

// 2. Memasang Global Middleware Logger
app.use(loggerMiddleware);

// Middleware bawaan untuk memparsing data JSON & URL-encoded
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 3. Registrasi Routing / Endpoint
app.use('/', viewRoutes);         // Route halaman (frontend)
app.use('/api', apiRoutes);       // Route khusus API

// Endpoint /api yang tidak dikenal -> 404 dalam bentuk JSON
app.use('/api', (req, res) => {
    res.status(404).json({ status: 'error', message: 'Endpoint API tidak ditemukan.' });
});

// Error handler harus dipasang paling akhir
app.use(errorHandler);

// 4. Menjalankan Server
app.listen(PORT, async () => {
    console.log(`====================================================`);
    console.log(`🚀 Server berhasil dijalankan!`);
    console.log(`💻 Frontend URL : http://localhost:${PORT}`);
    console.log(`💬 Halaman Chat : http://localhost:${PORT}/bantuan`);
    console.log(`🌐 API Status   : http://localhost:${PORT}/api/status`);
    console.log(`📦 API Produk   : http://localhost:${PORT}/api/produk`);
    console.log(`🛠️  Kelola Produk : http://localhost:${PORT}/produk`);
    try {
        const cfg = await db.testConnection();
        console.log(`🗄️  Database      : terhubung (${cfg.user}@${cfg.host}:${cfg.port}/${cfg.database})`);
    } catch (err) {
        console.log(`❌ Database      : GAGAL terhubung - ${err.message}`);
        console.log(`   Cek file .env lalu jalankan: npm run db:setup`);
    }
    console.log(`====================================================`);
});
