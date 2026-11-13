const express = require('express');
const router = express.Router();
const apiController = require('../controllers/apiController');
const chatController = require('../controllers/chatController');

router.get('/status', apiController.getStatus);

// CRUD produk
router.get('/produk', apiController.getProduk);
router.get('/produk/:id', apiController.getProdukById);
router.post('/produk', apiController.createProduk);
router.put('/produk/:id', apiController.updateProduk);
router.delete('/produk/:id', apiController.deleteProduk);

router.post('/chat', chatController.kirimPesan);

module.exports = router;
