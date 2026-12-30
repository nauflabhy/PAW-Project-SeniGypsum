// Request logging (satu baris JSON per request) + pencatatan metrik.
const { randomUUID } = require('node:crypto');
const metrics = require('../utils/metrics');

const VALID_ID = /^[\w-]{1,64}$/;

/**
 * Memberi setiap request X-Request-Id, lalu mencatat status dan durasinya.
 * Body, header, dan query string sengaja tidak dicatat agar data sensitif tidak masuk log.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 * @returns {void}
 */
const loggerMiddleware = (req, res, next) => {
  const start = process.hrtime.bigint();
  const incoming = req.get('X-Request-Id');
  req.id = incoming && VALID_ID.test(incoming) ? incoming : `req-${randomUUID().slice(0, 8)}`;
  res.set('X-Request-Id', req.id);
  const path = req.originalUrl.split('?')[0];

  res.on('finish', () => {
    const duration = Number((Number(process.hrtime.bigint() - start) / 1e6).toFixed(1));
    metrics.record(res.statusCode, duration);
    console.log(JSON.stringify({
      timestamp: new Date().toISOString(),
      request_id: req.id,
      method: req.method,
      path,
      status: res.statusCode,
      response_time_ms: duration
    }));
  });

  next();
};

module.exports = loggerMiddleware;
