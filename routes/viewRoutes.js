const express = require('express');
const router = express.Router();
const viewController = require('../controllers/viewController');

router.get('/', viewController.renderHome);
router.get('/produk', viewController.renderProduk);   // halaman kelola produk (CRUD)
router.get('/bantuan', viewController.renderBantuan);

module.exports = router;
