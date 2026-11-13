const ProductModel = require('../models/productModel');
const asyncHandler = require('../utils/asyncHandler');
const { parseId } = require('../utils/validator');

const viewController = {
  renderHome: asyncHandler(async (req, res) => {
    const dataProduk = await ProductModel.getAll();
    res.render('index', { produkList: dataProduk });
  }),

  // Halaman CRUD; isi tabelnya diambil browser dari GET /api/produk
  renderProduk: (req, res) => {
    res.render('produk');
  },

  renderBantuan: asyncHandler(async (req, res) => {
    // Jika datang dari tombol "Tanya produk ini", chatbot langsung membahas produk tersebut
    const id = parseId(req.query.produk);
    const produkDipilih = id ? await ProductModel.getById(id) : null;
    res.render('bantuan', { produkDipilih });
  })
};

module.exports = viewController;
