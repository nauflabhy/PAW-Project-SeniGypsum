# Toko Seni Gypsum — CRUD Produk (Express + EJS + MySQL)

## Cara menjalankan
1. Nyalakan MySQL (XAMPP / Laragon / MySQL Server).
2. `npm install`
3. Salin `.env.example` menjadi `.env`, sesuaikan `DB_USER` / `DB_PASSWORD` (file `.env` tidak ikut ke GitHub).
4. `npm run db:setup` → membuat database `senigypsum`, tabel `produk`, dan 5 data awal.
   (Alternatif: import `config/schema.sql` lewat phpMyAdmin.)
5. `npm start` → buka http://localhost:5173 (halaman CRUD: http://localhost:5173/produk)

## Endpoint
| Method | Path | Keterangan | Sukses | Gagal |
|---|---|---|---|---|
| GET | /api/status | cek server | 200 | – |
| GET | /api/produk | semua produk | 200 | – |
| GET | /api/produk/:id | satu produk | 200 | 400 (ID salah), 404 |
| POST | /api/produk | tambah | 201 | 400 (validasi) |
| PUT | /api/produk/:id | ubah | 200 | 400, 404 |
| DELETE | /api/produk/:id | hapus | 200 | 400, 404 |

Body POST/PUT (JSON):
```json
{ "name": "Gypsum Board 12mm", "price": 85000, "category": "Board Gypsum", "spec": "Ketebalan 12mm" }
```

## Checklist pengujian (isi hasil + screenshot untuk laporan)
**Backend (Postman / Thunder Client)**
- [ ] GET /api/produk → 5 data awal
- [ ] POST /api/produk → 201, cek baris baru di tabel `produk`
- [ ] GET /api/produk/:id (id baru) → 200
- [ ] PUT /api/produk/:id → 200, cek kolom berubah di database
- [ ] DELETE /api/produk/:id → 200, baris hilang di database
- [ ] GET /api/produk/9999 → 404; POST body kosong → 400
- [ ] Terminal menampilkan log `[timestamp] METHOD /path - Status: xxx`

**Frontend (http://localhost:5173/produk)**
- [ ] Tabel tampil dari database
- [ ] Tambah lewat form → muncul di tabel + di database
- [ ] Edit → data berubah di tabel + di database
- [ ] Hapus → hilang dari tabel + dari database
- [ ] Refresh halaman → data tetap (bukan data sementara)

## Struktur
`config/` (database.js, appConfig.js, schema.sql) · `models/productModel.js` (semua query SQL) ·
`controllers/` · `routes/` · `middlewares/` (logger, errorHandler) · `views/` (EJS) · `utils/` (validator, asyncHandler, setupDb)
