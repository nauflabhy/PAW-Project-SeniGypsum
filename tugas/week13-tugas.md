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
