const express = require('express');
const router = express.Router();
const apiController = require('../controllers/apiController');
const { validateId, validateProdukBody } = require('../middlewares/validateProdukInput');

router.get('/status', apiController.getStatus);

// CRUD produk
router.get('/produk', apiController.getProduk);
router.get('/produk/:id', validateId, apiController.getProdukById);
router.post('/produk', validateProdukBody, apiController.createProduk);
router.put('/produk/:id', validateId, validateProdukBody, apiController.updateProduk);
router.delete('/produk/:id', validateId, apiController.deleteProduk);

module.exports = router;
