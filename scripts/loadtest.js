/**
 * Load test sederhana lewat HTTP (tanpa library tambahan).
 * Pemakaian: node scripts/loadtest.js [jumlahRequest] [concurrency] [baseUrl] [endpoint,...]
 */
const [total = 200, concurrency = 20] = process.argv.slice(2, 4).map(Number).filter(Boolean);
const baseUrl = process.argv[4] || 'http://localhost:5173';
const endpoints = (process.argv[5] || '/health,/,/api/produk').split(',');
const TIMEOUT_MS = 10000;

/**
 * Persentil metode nearest-rank.
 * @param {number[]} sorted - durasi yang sudah diurutkan naik.
 * @param {number} p - persentil (0-100).
 * @returns {number} nilai persentil.
 */
const percentile = (sorted, p) => sorted[Math.max(0, Math.ceil((p / 100) * sorted.length) - 1)];

/**
 * Menembak satu endpoint sebanyak `total` request dengan `concurrency` paralel.
 * @param {string} path - endpoint yang diuji.
 * @returns {Promise<Object>} satu baris hasil untuk tabel.
 */
async function run(path) {
  const durations = [];
  const statuses = {};
  let next = 0;
  const started = performance.now();

  await Promise.all(Array.from({ length: concurrency }, async () => {
    while (next < total) {
      next += 1;
      const t0 = performance.now();
      let key;
      try {
        const res = await fetch(baseUrl + path, { signal: AbortSignal.timeout(TIMEOUT_MS) });
        await res.arrayBuffer();
        key = res.status;
      } catch (err) {
        key = err.name === 'TimeoutError' ? 'timeout' : 'gagal_koneksi';
      }
      durations.push(performance.now() - t0);
      statuses[key] = (statuses[key] || 0) + 1;
    }
  }));

  const seconds = (performance.now() - started) / 1000;
  durations.sort((a, b) => a - b);
  const ms = (p) => Number(percentile(durations, p).toFixed(1));
  return {
    endpoint: path,
    'p50 (ms)': ms(50),
    'p95 (ms)': ms(95),
    'p99 (ms)': ms(99),
    RPS: Number((total / seconds).toFixed(1)),
    'HTTP status': Object.entries(statuses).map(([k, v]) => `${k}: ${v}`).join(', ')
  };
}

(async () => {
  console.log(`Target ${baseUrl} | request ${total} | concurrency ${concurrency}`);
  const results = [];
  for (const path of endpoints) results.push(await run(path));
  console.table(results);
})();
