// Definisi tabel `produk` memakai Sequelize.
// Struktur kolomnya sama dengan config/schema.sql sebelumnya.
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Produk = sequelize.define(
  'Produk',
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false
    },
    price: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false
    },
    category: {
      type: DataTypes.STRING(50),
      allowNull: false
    },
    spec: {
      type: DataTypes.STRING(255),
      allowNull: false,
      defaultValue: ''
    }
  },
  {
    tableName: 'produk',
    freezeTableName: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  }
);

module.exports = Produk;
