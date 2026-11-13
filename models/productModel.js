// Model: satu-satunya tempat yang menulis query SQL untuk tabel produk.
const db = require('../config/database');

const COLUMNS = 'id, name, price, category, spec';

const Product = {
  getAll: async () => {
    const [rows] = await db.query(`SELECT ${COLUMNS} FROM produk ORDER BY id ASC`);
    return rows;
  },

  getById: async (id) => {
    const [rows] = await db.query(`SELECT ${COLUMNS} FROM produk WHERE id = ?`, [id]);
    return rows[0] || null;
  },

  create: async ({ name, price, category, spec }) => {
    const [result] = await db.query(
      'INSERT INTO produk (name, price, category, spec) VALUES (?, ?, ?, ?)',
      [name, price, category, spec]
    );
    return Product.getById(result.insertId);
  },

  update: async (id, { name, price, category, spec }) => {
    await db.query(
      'UPDATE produk SET name = ?, price = ?, category = ?, spec = ? WHERE id = ?',
      [name, price, category, spec, id]
    );
    return Product.getById(id);
  },

  remove: async (id) => {
    const [result] = await db.query('DELETE FROM produk WHERE id = ?', [id]);
    return result.affectedRows > 0;
  }
};

module.exports = Product;
