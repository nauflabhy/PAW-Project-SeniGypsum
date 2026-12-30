// Metrik performa di memori (kembali nol saat server restart).
const MAX_SAMPLES = 1000; // persentil dihitung dari 1000 request terakhir agar memori tetap terbatas

const durations = [];
const statusCount = {};
let total = 0;
let errors5xx = 0;

/**
 * Mencatat satu request yang sudah selesai.
 * @param {number} status - HTTP status respons.
 * @param {number} durationMs - lama pemrosesan dalam milidetik.
 * @returns {void}
 */
const record = (status, durationMs) => {
  total += 1;
  statusCount[status] = (statusCount[status] || 0) + 1;
  if (status >= 500) errors5xx += 1;
  durations.push(durationMs);
  if (durations.length > MAX_SAMPLES) durations.shift();
};

/**
 * Ringkasan metrik untuk GET /api/metrics.
 * @returns {Object} total request, sebaran status, error 5xx, p50/p95/p99, dan memori.
 */
const snapshot = () => {
  const sorted = [...durations].sort((a, b) => a - b);
  const percentile = (p) =>
    sorted.length ? sorted[Math.ceil((p / 100) * sorted.length) - 1] : 0;
  const mb = (bytes) => Number((bytes / 1024 / 1024).toFixed(1));
  const memory = process.memoryUsage();

  return {
    total_requests: total,
    http_status: { ...statusCount },
    errors_5xx: errors5xx,
    response_time_ms: { p50: percentile(50), p95: percentile(95), p99: percentile(99), samples: sorted.length },
    memory_mb: { rss: mb(memory.rss), heap_used: mb(memory.heapUsed) },
    uptime_s: Math.round(process.uptime())
  };
};

module.exports = { record, snapshot };
