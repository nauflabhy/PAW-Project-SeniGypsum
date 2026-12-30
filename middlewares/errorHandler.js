// Penanganan error terpusat: JSON untuk /api, teks sederhana untuk halaman.
const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);

  // Body JSON rusak dari client = kesalahan client (400), bukan server
  const status = err.type === 'entity.parse.failed' ? 400 : err.status || 500;
  if (status >= 500) console.error(`[ERROR] request_id=${req.id}`, err);

  const message =
    status === 400 && err.type === 'entity.parse.failed'
      ? 'Format JSON tidak valid.'
      : status >= 500
        ? 'Terjadi kesalahan pada server. Pastikan database berjalan.'
        : err.message;

  if (req.originalUrl.startsWith('/api')) {
    return res.status(status).json({ success: false, status: 'error', message });
  }
  res.status(status).send(message);
};

module.exports = errorHandler;
