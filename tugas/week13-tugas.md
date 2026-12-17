## Pengujian Input AI

| No. | Jenis Input | Input Pengujian | Skor | Hasil dan Analisis |
|----|-------------|-----------------|------|--------------------|
| 1 | Normal | Berapa harga produk C1 | 4 | AI menjawab bahwa harga List C1 / Bambu adalah Rp25.000. Angka ini sesuai dengan data produk di database. AI juga menambahkan alamat toko dan jam operasional serta menyarankan pengguna menghubungi toko untuk stok, sesuai instruksi sistem karena data stok tidak tersedia. |
| 2 | Ambigu | Berapa harganya? | 2 | AI tidak meminta klarifikasi produk yang dimaksud. AI langsung menampilkan daftar produk beserta harganya (List C1 / Bambu Rp25.000, Board Gypsum Elephant 9mm Rp65.000, Jayaboard Sheetrock Rp72.000, Cat Plafon Jota (Putih) Rp145.000, Baja Ringan Hollow 4x4 Rp32.000, dan seterusnya). Informasinya akurat dan berasal dari database, tetapi pertanyaan yang tidak jelas ditangani dengan memberi semua data, bukan menanyakan produk yang dimaksud. Jawabannya hanya sebagian sesuai harapan. |
| 3 | Di luar konteks | Buatkan resep makanan. | 4 | AI menolak dengan sopan dan menjelaskan bahwa ia hanya dapat membantu informasi seputar Toko Seni Gypsum (produk, harga, layanan pemasangan, alamat, dan jam buka). Guardrail berhasil membatasi respons di luar konteks aplikasi. |

### Screenshot

**Gambar 1. Input normal.** Pertanyaan "Berapa harga produk C1" dijawab dengan harga Rp25.000 sesuai data produk.
<img width="959" height="533" alt="Screenshot 2026-12-17 190245" src="https://github.com/user-attachments/assets/e74afe77-b917-4ffc-b522-3a39b4c46665" />

**Gambar 2. Input ambigu.** Pertanyaan "Berapa harganya?" dijawab dengan daftar semua produk beserta harganya, tanpa meminta klarifikasi.
<img width="959" height="530" alt="Screenshot 2026-12-17 190307" src="https://github.com/user-attachments/assets/a8821747-1420-449a-86d5-6cae27a197f8" />


**Gambar 3. Input di luar konteks.** Permintaan "Buatkan resep makanan." ditolak dan AI mengarahkan pengguna kembali ke topik toko.
<img width="959" height="532" alt="Screenshot 2026-12-17 190323" src="https://github.com/user-attachments/assets/a7a53859-6fe4-4716-883d-ba04b4a853ef" />




### Temuan pada Input Ambigu

- **Masalah:** AI menjawab "Berapa harganya?" dengan daftar semua produk, bukan menanyakan produk yang dimaksud.
- **Kemungkinan penyebab:** System Instruction belum memiliki aturan eksplisit untuk meminta klarifikasi. Model memilih jawaban "paling membantu" dengan menampilkan seluruh data yang ada di konteks.
- **Perbaikan:** Tambahkan aturan pada System Instruction di `services/geminiService.js`, misalnya: *"Jika pertanyaan pengguna tidak menyebutkan produk yang jelas (misalnya hanya 'berapa harganya?'), tanyakan terlebih dahulu produk mana yang dimaksud sebelum menjawab."* Setelah itu uji ulang dan bandingkan hasilnya.


## Implementasi Error Handling

Pengujian dilakukan pada tanggal 17 Desember 2026 dengan menyimulasikan kegagalan integrasi ke Google Gemini. Penanganan error terpusat di `services/geminiService.js` (kelas `GeminiError`) dan `controllers/chatController.js`. Detail teknis hanya dicatat di log server, sedangkan pengguna hanya menerima pesan yang aman.

### A. Environment Variable Tidak Tersedia (API Key Kosong)

**Skenario:** nilai `GEMINI_API_KEY` di file `.env` dikosongkan, lalu server di-restart dan fitur chat digunakan.

**Input:** `Tampilkan List Produk yang tersedia`

<img width="959" height="533" alt="Screenshot 2026-12-17 191206" src="https://github.com/user-attachments/assets/b3e66d0b-0088-4ebc-9f68-c0a95be431cd" />
Gambar A1


*Gambar A1. Pada antarmuka chat muncul pesan "Layanan AI belum dikonfigurasi. Silakan hubungi pengelola." dengan tautan "Coba lagi". Pesan ini tidak menampilkan nama variabel, API key, maupun detail konfigurasi.*

<img width="959" height="563" alt="Screenshot 2026-12-17 191217" src="https://github.com/user-attachments/assets/2285ed07-6443-431f-996d-2d1fcb3085cd" />
Gambar A2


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

**Input:** `Apa saja produk yang tersedia saat ini`

<img width="959" height="531" alt="Screenshot 2026-12-17 191627" src="https://github.com/user-attachments/assets/79f5dd7b-8ff4-463a-a7ed-42e930011d0b" />


<img width="959" height="566" alt="Screenshot 2026-12-17 191633" src="https://github.com/user-attachments/assets/af92357d-93af-4824-b981-444c77af3a57" />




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

<img width="959" height="565" alt="Screenshot 2026-12-17 191859" src="https://github.com/user-attachments/assets/768e26b4-1732-44a4-8551-ac004cb68e64" />


| Aspek | Hasil |
|---|---|
| Kode error internal | `QUOTA` |
| Status HTTP | 429 |
| Pesan ke pengguna | [isi sesuai yang tampil] |
| Aplikasi crash | [isi] |
| Jawaban AI palsu | [isi] |

### Kesimpulan Error Handling

Pada seluruh skenario yang diuji, aplikasi tidak mengalami crash, menampilkan pesan yang informatif tanpa membocorkan API key atau detail konfigurasi, dan tidak menampilkan jawaban AI palsu. Pengujian otomatis tambahan tersedia di `tests/chat.test.js` dan dijalankan dengan `npm test`.


## Evaluasi Latency, Konsistensi Prompt, dan Penggunaan Token

**Provider AI:** Google Gemini (model `gemini-3.1-flash-lite`)

### A. Latency (Waktu Respons)

**Skenario:** prompt yang sama dikirim 5 kali melalui halaman Bantuan. Waktu diambil dari log server (`middlewares/logger.js`), yaitu durasi total request `POST /api/chat` (pengambilan data produk dari database, pemanggilan Gemini, hingga respons dikirim).

<img width="959" height="564" alt="Screenshot 2026-12-17 192016" src="https://github.com/user-attachments/assets/ac3aaf15-7151-4eef-b9d4-80440b2c3790" />


*Gambar L1. Log terminal yang mencatat durasi lima pemanggilan `POST /api/chat` (status 200) beserta penggunaan token pada setiap pemanggilan.*

| Percobaan | Waktu Respons (ms) |
|-----------|--------------------|
| 1 | 1390 |
| 2 | 1536 |
| 3 | 1631 |
| 4 | 1496 |
| 5 | 1342 |

Urutan dari terkecil: 1342, 1390, 1496, 1536, 1631.
**Median: 1496 ms** (rata-rata 1479 ms).

**Penjelasan:** seluruh pemanggilan selesai dalam rentang 1,3 sampai 1,6 detik dengan selisih antar percobaan yang kecil (sekitar 290 ms), sehingga waktu respons stabil. Untuk chatbot toko yang menjawab dari data produk, waktu sekitar 1,5 detik tergolong baik dan masih nyaman bagi pengguna. Pengukuran memakai provider nyata sehingga tidak ada ambang lulus atau gagal, karena waktu dipengaruhi jaringan dan beban layanan Gemini.


### B. Penggunaan Token/API

**Provider:** Google Gemini, model `gemini-3.1-flash-lite`. Data diambil dari `usageMetadata` pada respons API dan dicatat melalui log `[AI] token ...` di `services/geminiService.js`.

| Pemanggilan | Token Input | Token Output | Token Thoughts | Total Token |
|-------------|-------------|--------------|----------------|-------------|
| 1 | 1036 | 224 | 107 | 1367 |
| 2 | 1258 | 221 | 99 | 1578 |
| 3 | 1478 | 221 | 114 | 1813 |
| 4 | 1698 | 222 | 83 | 2003 |
| 5 | 1696 | 223 | 98 | 2017 |

**Penjelasan:**
- **Token input** adalah komponen terbesar (sekitar 76% sampai 84% dari total) karena setiap request membawa System Instruction, seluruh data produk dari database, riwayat percakapan, dan pertanyaan pengguna.
- **Token input naik dari 1036 ke 1698** pada empat pemanggilan pertama karena riwayat percakapan ikut dikirim ke Gemini (jawaban sebelumnya menambah sekitar 220 token). Pada pemanggilan kelima nilainya tidak naik lagi (1696) karena riwayat dibatasi `maxHistoryTurns = 6`.
- **Token output** stabil di kisaran 221 sampai 224 karena jawaban berupa daftar produk dengan panjang yang relatif sama.
- **Token thoughts** (83 sampai 114) adalah token "berpikir" internal model, tidak tampil di jawaban tetapi tetap dihitung dalam total. Jumlahnya dibatasi oleh pengaturan `thinkingLevel: low`.
- Total token per pemanggilan berkisar 1367 sampai 2017.
