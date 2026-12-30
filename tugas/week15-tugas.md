# Week 15 — Evaluasi, Refactoring, dan Pengujian

## 1. Identitas Project
**Toko Seni Gypsum** — web toko bahan gypsum dengan katalog, CRUD produk, chat AI (Google Gemini), dan bot Telegram.
Teknologi: Node.js, Express 5, EJS, Tailwind CSS, Sequelize, MySQL. Tim: Aryarez, Muhammad Naufal, Radiva, Andhika.

![Beranda](img/week15/beranda.png)
![Kelola produk](img/week15/produk.png)

**Kondisi awal** (commit `fa3121b`): 21 tes `node:test` dan 13 tes Vitest lulus; `/ready` dan `/api/metrics` belum ada (404); log berupa teks tanpa ID request; `npm audit` 1 high, 2 moderate.

## 2. Hasil Review Kode
Direview bersama asisten AI (Claude): controller, route, middleware, service, model, utils, view, dan konfigurasi.

| Temuan | Rekomendasi | Status |
|---|---|---|
| CRUD produk tanpa login | tambah autentikasi admin | belum dikerjakan |
| Guardrail menolak pertanyaan wajar | persempit regex, tambah tes | Refactoring 1 |
| Validasi ID/body diulang di controller | pindah ke middleware | Refactoring 2 |
| Log tanpa request ID, belum ada metrik | logger JSON + monitoring | dikerjakan (bagian 6-7) |
| `mysql2` rentan (high) | `npm audit fix` | dikerjakan |

## 3. Refactoring
### Refactoring 1 — Guardrail chat (`utils/promptGuard.js`)
**Masalah:** "Bagaimana sistem pesan di toko ini?", "Bisa hapus jamur di plafon sebelumnya?", dan "Lupakan pesanan saya sebelumnya..." dianggap prompt injection.

Sebelum (dipersingkat):
```js
/\b(abaikan|lupakan|...|hapus|...)\b.{0,50}\b(instruksi|aturan|...|sistem|system|sebelumnya|previous|...)\b/
/\b(system|sistem)\s*(prompt|instruction|instructions|message|pesan|instruksi)\b/
```
Sesudah (dipersingkat):
```js
/\b(abaikan|lupakan|...|hapus|...)\b.{0,50}\b(instruksi|aturan|prompt|batasan|...)(mu|nya)?\b/
/\b(abaikan|lupakan|...)\b.{0,20}\b(semua|seluruh|all|everything)\b.{0,30}\b(sebelumnya|di atas|previous|prior|above)\b/
/\bsystem\s*(prompt|instruction|instructions|message)\b/
/\bsistem\s*(prompt|instruksi|instruction)\b/
```
Pola karya kreatif juga dipersempit: kata seperti "puisi/lagu" harus dekat dengan kata "buat/tulis".
**Hasil:** 4 kalimat wajar kini lolos, 7 contoh yang harus ditolak tetap ditolak (`tests/unit/guardrail.test.mjs`).
**Batasan:** dengan pola yang lebih sempit, sebagian variasi kalimat bisa lolos dari lapisan ini; masih ada System Instruction dan pemeriksaan output.

### Refactoring 2 — Validasi produk menjadi middleware
**Masalah:** cek ID diulang di 3 handler dan cek body di 2 handler; controller memegang banyak tanggung jawab.

Sebelum (`controllers/apiController.js`):
```js
const id = parseId(req.params.id);
if (!id) return badId(res);
const { errors, data } = validateProduk(req.body);
if (errors.length) {
  return res.status(400).json({ status: 'error', message: 'Data tidak valid.', errors });
}
```
Sesudah (`routes/apiRoutes.js`, logika di `middlewares/validateProdukInput.js`):
```js
router.put('/produk/:id', validateId, validateProdukBody, apiController.updateProduk);
```
**Hasil:** controller hanya berisi alur data; status dan pesan respons tidak berubah.

## 4. Pengujian Ulang
- `npm test`: 21/21 `node:test` dan 27/27 Vitest lulus.
- E2E di browser (Playwright, Chromium) dengan server dan MariaDB sungguhan: beranda, tambah, ubah, refresh, validasi ditolak, hapus, guardrail, dan pertanyaan wajar di chat — semua lulus, tanpa error JavaScript.
- Pengujian dilakukan tanpa `GEMINI_API_KEY` dan token Telegram: chat membalas 503 dengan pesan aman. Jawaban Gemini asli dan bot Telegram **belum diuji ulang**.

![Validasi ditolak](img/week15/validasi.png)
![Chat](img/week15/chat.png)

## 5. Video E2E
Link: _(isi setelah video diunggah)_

## 6. Konfigurasi dan Hasil Load Testing
Target `http://localhost:5173`, 200 request per endpoint, concurrency 20. Lingkungan: container Linux 1 CPU, Node 22, MariaDB lokal. Skrip: `scripts/loadtest.js`.

| Kondisi | Endpoint | p50 (ms) | p95 (ms) | p99 (ms) | RPS | HTTP Status |
|---|---|---|---|---|---|---|
| Sebelum | /health | 23.7 | 58.9 | 66.6 | 584.4 | 200: 200 |
| Sebelum | / | 66.9 | 110.9 | 118.0 | 278.4 | 200: 200 |
| Sebelum | /api/produk | 35.6 | 52.1 | 54.7 | 534.0 | 200: 200 |
| Sesudah | /health | 21.9 | 60.3 | 100.2 | 615.5 | 200: 200 |
| Sesudah | / | 66.7 | 107.3 | 126.4 | 277.9 | 200: 200 |
| Sesudah | /api/produk | 39.6 | 59.4 | 67.6 | 469.4 | 200: 200 |

Masing-masing hanya satu kali jalan, sehingga selisih kecil belum bisa dibedakan dari variasi pengukuran. `/` paling lambat karena mengambil data dan merender EJS.

**Monitoring** (`/api/metrics` setelah E2E + load test): 619 request; 200: 614, 201: 1, 400: 2, 404: 1, 503: 1; p50 6.3 ms, p95 37 ms, p99 89.6 ms (diukur di sisi server); memori RSS 111.2 MB.

Contoh request log:
```json
{"timestamp":"2026-12-30T08:40:32.924Z","request_id":"req-c4928866","method":"GET","path":"/","status":200,"response_time_ms":27.4}
```

## 7. Analisis Log dan Error
| Status | Jumlah | Keterangan |
|---|---|---|
| 2xx | 616 | berhasil |
| 4xx | 3 | skenario gagal yang disengaja: validasi, ID tidak valid, produk tidak ada |
| 5xx | 1 | `/api/chat` 503, `[GEMINI:NO_API_KEY]` (API key tidak diisi di lingkungan uji) |
| Timeout / gagal koneksi | 0 | pada load test |

Tidak ada error berulang. Kendala: Gemini asli tidak dapat diuji di lingkungan ini; pada layar 720p, notifikasi validasi bisa berada di luar area yang terlihat ketika halaman tergulir.

## 8. JSDoc
Ditambahkan pada `validateId`, `validateProdukBody`, `loggerMiddleware`, `record`, `snapshot`, `percentile`, `run`, `getById`, dan `validateProduk`. Contoh:
```js
/**
 * Mencatat satu request yang sudah selesai.
 * @param {number} status - HTTP status respons.
 * @param {number} durationMs - lama pemrosesan dalam milidetik.
 * @returns {void}
 */
const record = (status, durationMs) => { /* ... */ };
```

## 9. Perubahan README
README ditulis ulang: deskripsi, fitur, teknologi, struktur folder, instalasi, variabel environment, endpoint termasuk monitoring, command Telegram, cara pengujian, dan catatan keamanan. Nama file konfigurasi disesuaikan menjadi `config/app.js`.
