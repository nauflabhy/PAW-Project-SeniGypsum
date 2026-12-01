// Koneksi database MySQL lewat Sequelize (ORM). Dikelola di satu tempat saja.
// Model memakai instance `sequelize` ini; controller tidak pernah menulis koneksi/query sendiri.
require('dotenv').config();
const { Sequelize } = require('sequelize');

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'senigypsum'
};

const sequelize = new Sequelize(dbConfig.database, dbConfig.user, dbConfig.password, {
  host: dbConfig.host,
  port: dbConfig.port,
  dialect: 'mysql',
  // Set DB_LOGGING=true di .env untuk melihat SQL yang dibuat Sequelize
  logging: process.env.DB_LOGGING === 'true' ? console.log : false,
  pool: { max: 10, min: 0, acquire: 30000, idle: 10000 },
  define: {
    charset: 'utf8mb4',
    collate: 'utf8mb4_unicode_ci'
  }
});

// Dipanggil saat server start agar masalah koneksi langsung terlihat di terminal
sequelize.testConnection = async () => {
  await sequelize.authenticate();
  return dbConfig;
};

module.exports = sequelize;
module.exports.dbConfig = dbConfig;
