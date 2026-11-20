// Pembatas jumlah request per IP (in-memory) agar kuota Gemini tidak habis oleh spam.
const rateLimiter = ({ windowMs = 60000, max = 20 } = {}) => {
  const hits = new Map(); // ip -> { count, resetAt }

  const timer = setInterval(() => {
    const now = Date.now();
    for (const [ip, entry] of hits) if (entry.resetAt <= now) hits.delete(ip);
  }, windowMs);
  timer.unref(); // jangan menahan proses Node agar tetap bisa berhenti

  return (req, res, next) => {
    const now = Date.now();
    const ip = req.ip || 'unknown';
    let entry = hits.get(ip);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(ip, entry);
    }

    entry.count += 1;
    if (entry.count > max) {
      res.set('Retry-After', String(Math.ceil((entry.resetAt - now) / 1000)));
      return res.status(429).json({
        success: false,
        message: 'Terlalu banyak pertanyaan dalam waktu singkat. Silakan tunggu sebentar lalu coba lagi.'
      });
    }
    next();
  };
};

module.exports = rateLimiter;
