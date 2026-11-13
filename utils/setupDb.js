// Menjalankan config/schema.sql: membuat database, tabel, dan data awal.
// Pemakaian: npm run db:setup
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

(async () => {
  const sql = fs.readFileSync(path.join(__dirname, '..', 'config', 'schema.sql'), 'utf8');
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true
  });
  try {
    await conn.query(sql);
    console.log('✅ Database & tabel produk siap, data awal sudah dimasukkan.');
  } finally {
    await conn.end();
  }
})().catch((err) => {
  console.error('❌ Gagal setup database:', err.message);
  process.exit(1);
});
