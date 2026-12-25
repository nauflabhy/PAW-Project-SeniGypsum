const ProductModel = require('../models/productModel');
const telegram = require('../services/telegramService');
const asyncHandler = require('../utils/asyncHandler');
const { validateProduk, parseId } = require('../utils/validator');

const notFound = (res, id) =>
  res.status(404).json({ status: 'error', message: `Produk dengan ID ${id} tidak ditemukan.` });

const badId = (res) =>
  res.status(400).json({ status: 'error', message: 'ID produk harus berupa bilangan bulat positif.' });

const apiController = {
  getStatus: (req, res) => {
    res.json({
      status: 'success',
      message: 'Server berjalan dengan baik',
      uptime: process.uptime()
    });
  },

  // GET /api/produk
  getProduk: asyncHandler(async (req, res) => {
    const data = await ProductModel.getAll();
    res.status(200).json({ status: 'success', total: data.length, data });
  }),

  // GET /api/produk/:id
  getProdukById: asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    if (!id) return badId(res);

    const produk = await ProductModel.getById(id);
    if (!produk) return notFound(res, id);
    res.status(200).json({ status: 'success', data: produk });
  }),

  // POST /api/produk
  createProduk: asyncHandler(async (req, res) => {
    const { errors, data } = validateProduk(req.body);
    if (errors.length) {
      return res.status(400).json({ status: 'error', message: 'Data tidak valid.', errors });
    }

    const produk = await ProductModel.create(data);
    telegram.notifyProduk('PRODUK BARU DITAMBAHKAN', produk); // tanpa await: tidak menunda response
    res.status(201).json({ status: 'success', message: 'Produk berhasil ditambahkan.', data: produk });
  }),

  // PUT /api/produk/:id
  updateProduk: asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    if (!id) return badId(res);

    const { errors, data } = validateProduk(req.body);
    if (errors.length) {
      return res.status(400).json({ status: 'error', message: 'Data tidak valid.', errors });
    }

    if (!(await ProductModel.getById(id))) return notFound(res, id);

    const produk = await ProductModel.update(id, data);
    telegram.notifyProduk('PRODUK DIPERBARUI', produk);
    res.status(200).json({ status: 'success', message: 'Produk berhasil diperbarui.', data: produk });
  }),

  // DELETE /api/produk/:id
  deleteProduk: asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    if (!id) return badId(res);

    const produk = await ProductModel.getById(id); // disimpan untuk isi notifikasi
    const terhapus = await ProductModel.remove(id);
    if (!terhapus) return notFound(res, id);
    if (produk) telegram.notifyProduk('PRODUK DIHAPUS', produk);
    res.status(200).json({ status: 'success', message: `Produk dengan ID ${id} berhasil dihapus.` });
  })
};

module.exports = apiController;
