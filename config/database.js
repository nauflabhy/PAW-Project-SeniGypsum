// Koneksi database MySQL dikelola di satu tempat saja (connection pool).
// Model memakai pool ini, controller tidak pernah menulis koneksi/query sendiri.
require('dotenv').config();
const mysql = require('mysql2/promise');

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'senigypsum'
};

const pool = mysql.createPool({
  ...dbConfig,
  waitForConnections: true,
  connectionLimit: 10,
  charset: 'utf8mb4'
});

// Dipanggil saat server start agar masalah koneksi langsung terlihat di terminal
pool.testConnection = async () => {
  const conn = await pool.getConnection();
  conn.release();
  return dbConfig;
};

module.exports = pool;
module.exports.dbConfig = dbConfig;
