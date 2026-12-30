// Validasi input endpoint produk, dipisah dari controller agar tidak diulang di tiap handler.
const { validateProduk, parseId } = require('../utils/validator');

/**
 * Memastikan :id berupa bilangan bulat positif; hasilnya disimpan di req.produkId.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 * @returns {void} Merespons 400 jika ID tidak valid.
 */
const validateId = (req, res, next) => {
  const id = parseId(req.params.id);
  if (!id) {
    return res.status(400).json({ status: 'error', message: 'ID produk harus berupa bilangan bulat positif.' });
  }
  req.produkId = id;
  next();
};

/**
 * Memvalidasi body produk; data yang sudah bersih disimpan di req.produkData.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 * @returns {void} Merespons 400 beserta daftar error jika data tidak valid.
 */
const validateProdukBody = (req, res, next) => {
  const { errors, data } = validateProduk(req.body);
  if (errors.length) {
    return res.status(400).json({ status: 'error', message: 'Data tidak valid.', errors });
  }
  req.produkData = data;
  next();
};

module.exports = { validateId, validateProdukBody };
