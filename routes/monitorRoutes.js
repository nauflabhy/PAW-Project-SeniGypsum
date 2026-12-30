// Endpoint pemantauan.
const express = require('express');
const db = require('../config/database');
const metrics = require('../utils/metrics');

const router = express.Router();

// Liveness: proses hidup dan bisa merespons
router.get('/health', (req, res) => res.json({ status: 'ok' }));

// Readiness: dependensi penting (database) siap dipakai
router.get('/ready', async (req, res) => {
  try {
    await db.authenticate();
    res.json({ status: 'ready', database: 'up' });
  } catch (err) {
    console.error(`[READY] request_id=${req.id} database: ${err.message}`);
    res.status(503).json({ status: 'not_ready', database: 'down' });
  }
});

router.get('/api/metrics', (req, res) => res.json(metrics.snapshot()));

module.exports = router;
