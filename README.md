# Toko Seni Gypsum

Aplikasi web toko bahan gypsum: katalog produk, pengelolaan produk (CRUD), asisten AI berbasis Google Gemini, dan bot admin Telegram.
Proyek kelompok: Aryarez, Muhammad Naufal, Radiva, Andhika.

## Fitur
- Beranda dan katalog produk dari database (`/`)
- Kelola produk: tambah, ubah, hapus (`/produk`)
- Chat asisten AI dengan guardrail, validasi input, dan rate limit (`/bantuan`)
- Notifikasi dan command bot Telegram untuk admin
- Request log JSON, `X-Request-Id`, health/readiness check, dan metrik

> **Catatan keamanan:** `/produk` dan endpoint tulis `/api/produk` belum memakai login. Jangan dibuka ke internet publik.

## Teknologi
Node.js, Express 5, EJS, Tailwind CSS (CDN), Sequelize, mysql2, MySQL/MariaDB, dotenv.
Pengujian: `node:test`, Vitest, Supertest.

## Struktur folder
```
config/       app.js (info toko), database, Gemini, seed
controllers/  logika request
middlewares/  logger, error handler, validasi, rate limit, guardrail
models/       model dan query produk
routes/       view, API, chat, monitoring
services/     Gemini dan Telegram
utils/        validator, guardrail, metrik, setup database
views/        halaman EJS
scripts/      load test
tests/        chat.test.js, unit/, integration/
tugas/        laporan praktikum
```

## Instalasi
Syarat: Node.js (diuji pada v22) dan MySQL/MariaDB yang sedang berjalan.

1. `npm install`
2. Salin `.env.example` menjadi `.env`, lalu isi.
3. `npm run db:setup` (**menghapus** tabel `produk` lalu mengisi 5 data awal)
4. `npm start`, buka http://localhost:5173

| Variabel | Keterangan |
|---|---|
| `PORT` | default 5173 |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | koneksi database |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | chat AI (tanpa key, chat membalas 503) |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | bot Telegram (opsional) |

Jangan pernah meng-commit `.env`.

## Endpoint
| Method | Path | Keterangan |
|---|---|---|
| GET | `/health` | proses hidup |
| GET | `/ready` | database siap (200) atau tidak (503) |
| GET | `/api/metrics` | total request, status, 5xx, p50/p95/p99, memori |
| GET | `/api/status` | status server |
| GET, POST | `/api/produk` | daftar / tambah (201) |
| GET, PUT, DELETE | `/api/produk/:id` | detail / ubah / hapus (400, 404) |
| POST | `/api/chat` | `{ "message": "...", "history": [] }`, pesan maks. 300 karakter, 20 request/menit per IP |

Body POST/PUT produk: `{ "name": "...", "price": 85000, "category": "...", "spec": "..." }`

Metrik disimpan di memori (hilang saat restart); persentil dihitung dari 1000 request terakhir.

## Command Telegram (khusus chat admin)
`/produk`, `/cari <kata>`, `/detail <id>`, `/ringkasan`, `/help`

## Pengujian
- `npm test` — tes chat (`node:test`) dan tes unit/integrasi (Vitest); tidak butuh MySQL atau API key.
- `npm run loadtest -- 200 20 http://localhost:5173 /health,/,/api/produk` — server harus sudah berjalan. Argumen: jumlah request, concurrency, URL, endpoint.
