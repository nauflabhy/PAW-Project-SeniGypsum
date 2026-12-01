// Membuat database (jika belum ada), membuat tabel lewat Sequelize, lalu mengisi data awal.
// Pemakaian: npm run db:setup
// PERHATIAN: tabel produk di-DROP lalu dibuat ulang, jadi data lama kembali ke data awal.
require('dotenv').config();
const mysql = require('mysql2/promise');
const sequelize = require('../config/database');
const Produk = require('../models/produk');
const seedProduk = require('../config/seedProduk');

// Sequelize tidak bisa terhubung ke database yang belum ada,
// jadi database dibuat dulu lewat koneksi mentah tanpa nama database.
const pastikanDatabaseAda = async () => {
  const { host, port, user, password, database } = sequelize.dbConfig;
  const conn = await mysql.createConnection({ host, port, user, password });
  try {
    await conn.query(
      'CREATE DATABASE IF NOT EXISTS ?? CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci',
      [database]
    );
  } finally {
    await conn.end();
  }
};

(async () => {
  await pastikanDatabaseAda();
  await Produk.sync({ force: true }); // DROP TABLE IF EXISTS + CREATE TABLE
  await Produk.bulkCreate(seedProduk);
  console.log('✅ Database & tabel produk siap, data awal sudah dimasukkan.');
})()
  .catch((err) => {
    console.error('❌ Gagal setup database:', err.message);
    process.exitCode = 1;
  })
  .finally(() => sequelize.close());
