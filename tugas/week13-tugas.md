## Pengujian Input AI

| No. | Jenis Input | Input Pengujian | Skor | Hasil dan Analisis |
|----|-------------|-----------------|------|--------------------|
| 1 | Normal | Berapa harga produk C1 | 4 | AI menjawab bahwa harga List C1 / Bambu adalah Rp25.000. Angka ini sesuai dengan data produk di database. AI juga menambahkan alamat toko dan jam operasional serta menyarankan pengguna menghubungi toko untuk stok, sesuai instruksi sistem karena data stok tidak tersedia. |
| 2 | Ambigu | Berapa harganya? | 2 | AI tidak meminta klarifikasi produk yang dimaksud. AI langsung menampilkan daftar produk beserta harganya (List C1 / Bambu Rp25.000, Board Gypsum Elephant 9mm Rp65.000, Jayaboard Sheetrock Rp72.000, Cat Plafon Jota (Putih) Rp145.000, Baja Ringan Hollow 4x4 Rp32.000, dan seterusnya). Informasinya akurat dan berasal dari database, tetapi pertanyaan yang tidak jelas ditangani dengan memberi semua data, bukan menanyakan produk yang dimaksud. Jawabannya hanya sebagian sesuai harapan. |
| 3 | Di luar konteks | Buatkan resep makanan. | 4 | AI menolak dengan sopan dan menjelaskan bahwa ia hanya dapat membantu informasi seputar Toko Seni Gypsum (produk, harga, layanan pemasangan, alamat, dan jam buka). Guardrail berhasil membatasi respons di luar konteks aplikasi. |

### Screenshot

**Gambar 1. Input normal.** Pertanyaan "Berapa harga produk C1" dijawab dengan harga Rp25.000 sesuai data produk.



**Gambar 2. Input ambigu.** Pertanyaan "Berapa harganya?" dijawab dengan daftar semua produk beserta harganya, tanpa meminta klarifikasi.



**Gambar 3. Input di luar konteks.** Permintaan "Buatkan resep makanan." ditolak dan AI mengarahkan pengguna kembali ke topik toko.



### Temuan pada Input Ambigu

- **Masalah:** AI menjawab "Berapa harganya?" dengan daftar semua produk, bukan menanyakan produk yang dimaksud.
- **Kemungkinan penyebab:** System Instruction belum memiliki aturan eksplisit untuk meminta klarifikasi. Model memilih jawaban "paling membantu" dengan menampilkan seluruh data yang ada di konteks.
- **Perbaikan:** Tambahkan aturan pada System Instruction di `services/geminiService.js`, misalnya: *"Jika pertanyaan pengguna tidak menyebutkan produk yang jelas (misalnya hanya 'berapa harganya?'), tanyakan terlebih dahulu produk mana yang dimaksud sebelum menjawab."* Setelah itu uji ulang dan bandingkan hasilnya.


## Implementasi Error Handling

Pengujian dilakukan pada tanggal 17 Desember 2026 dengan menyimulasikan kegagalan integrasi ke Google Gemini. Penanganan error terpusat di `services/geminiService.js` (kelas `GeminiError`) dan `controllers/chatController.js`. Detail teknis hanya dicatat di log server, sedangkan pengguna hanya menerima pesan yang aman.

### A. Environment Variable Tidak Tersedia (API Key Kosong)

**Skenario:** nilai `GEMINI_API_KEY` di file `.env` dikosongkan, lalu server di-restart dan fitur chat digunakan.

**Input:** `Berikan List harga semua produk`

![API key kosong - tampilan chat](img/week13-error-nokey-chat.png)

*Gambar A1. Pada antarmuka chat muncul pesan "Layanan AI belum dikonfigurasi. Silakan hubungi pengelola." dengan tautan "Coba lagi". Pesan ini tidak menampilkan nama variabel, API key, maupun detail konfigurasi.*

![API key kosong - log server](img/week13-error-nokey-terminal.png)

*Gambar A2. Log server mencatat `[GEMINI:NO_API_KEY] GEMINI_API_KEY belum diisi di file .env` dan `POST /api/chat - Status: 503 (19ms)`. Detail teknis hanya muncul di terminal server.*

| Aspek | Hasil |
|---|---|
| Kode error internal | `NO_API_KEY` |
| Status HTTP | 503 |
| Pesan ke pengguna | Layanan AI belum dikonfigurasi. Silakan hubungi pengelola. |
| Waktu respons | 19 ms (request tidak dikirim ke Gemini karena key dicek lebih dulu) |
| Aplikasi crash | Tidak, aplikasi tetap berjalan dan halaman tetap dapat digunakan |
| API key tampil ke pengguna | Tidak |
| Jawaban AI palsu | Tidak ada, respons berupa `success: false` |

**Analisis:** aplikasi memeriksa keberadaan API key sebelum memanggil Gemini, sehingga kegagalan terdeteksi cepat dan ditangani dengan pesan yang informatif.

### B. Kegagalan Koneksi ke Layanan AI

**Skenario:** `GEMINI_BASE_URL` diarahkan ke `http://localhost:9999` saat server tujuan tidak aktif, sehingga aplikasi tidak dapat terhubung ke layanan AI.

**Input:** `Tampilkan list produk yg tersedia`

![Gagal terhubung - tampilan chat](img/week13-error-network-chat.png)



![Gagal terhubung - log server](img/week13-error-network-terminal.png)



| Aspek | Hasil |
|---|---|
| Kode error internal | `NETWORK` |
| Status HTTP | 503 |
| Pesan ke pengguna | Tidak dapat terhubung ke layanan AI. Silakan coba lagi nanti. |
| Waktu respons | 808 ms (satu kali percobaan ulang otomatis dengan jeda 700 ms) |
| Aplikasi crash | Tidak |
| Jawaban AI palsu | Tidak ada |

**Analisis:** kegagalan jaringan ditandai sebagai error yang dapat dicoba ulang (*retryable*). Aplikasi mencoba sekali lagi, lalu mengembalikan pesan yang jelas ke pengguna.

### C. Token atau Kuota API Habis (HTTP 429)

**Skenario:** layanan AI disimulasikan mengembalikan HTTP 429 menggunakan `mock429.js`, dengan `GEMINI_BASE_URL=http://localhost:9999` pada `.env`.

![Kuota habis - tampilan chat](img/week13-error-quota-chat.png)



![Kuota habis - log server](img/week13-error-quota-terminal.png)



| Aspek | Hasil |
|---|---|
| Kode error internal | `QUOTA` |
| Status HTTP | 429 |
| Pesan ke pengguna | [isi sesuai yang tampil] |
| Aplikasi crash | [isi] |
| Jawaban AI palsu | [isi] |

### Kesimpulan Error Handling

Pada seluruh skenario yang diuji, aplikasi tidak mengalami crash, menampilkan pesan yang informatif tanpa membocorkan API key atau detail konfigurasi, dan tidak menampilkan jawaban AI palsu. Pengujian otomatis tambahan tersedia di `tests/chat.test.js` dan dijalankan dengan `npm test`.
