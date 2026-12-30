// Model: satu-satunya tempat yang mengakses tabel produk (lewat Sequelize).
// Controller & service tetap memanggil getAll/getById/create/update/remove seperti sebelumnya,
// dan hasilnya berupa objek biasa { id, name, price, category, spec }.
const Produk = require('./produk');

const ATTRIBUTES = ['id', 'name', 'price', 'category', 'spec'];

const Product = {
  getAll: async () =>
    Produk.findAll({ attributes: ATTRIBUTES, order: [['id', 'ASC']], raw: true }),

  /**
   * Mengambil satu produk berdasarkan ID.
   * @param {number} id - ID produk.
   * @returns {Promise<{id:number,name:string,price:number,category:string,spec:string}|null>} null jika tidak ada.
   */
  getById: async (id) =>
    Produk.findByPk(id, { attributes: ATTRIBUTES, raw: true }),

  create: async ({ name, price, category, spec }) => {
    const baru = await Produk.create({ name, price, category, spec });
    return Product.getById(baru.id);
  },

  update: async (id, { name, price, category, spec }) => {
    await Produk.update({ name, price, category, spec }, { where: { id } });
    return Product.getById(id);
  },

  remove: async (id) => {
    const jumlahTerhapus = await Produk.destroy({ where: { id } });
    return jumlahTerhapus > 0;
  }
};

module.exports = Product;
