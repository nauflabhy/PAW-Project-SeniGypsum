-- Struktur tabel + data awal untuk Toko Seni Gypsum.
-- Jalankan lewat:  npm run db:setup   (atau import file ini di phpMyAdmin / MySQL Workbench)
-- PERHATIAN: tabel produk di-DROP lalu dibuat ulang, jadi data lama akan kembali ke data awal.

CREATE DATABASE IF NOT EXISTS senigypsum
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE senigypsum;

DROP TABLE IF EXISTS produk;

CREATE TABLE produk (
  id         INT UNSIGNED  NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name       VARCHAR(100)  NOT NULL,
  price      INT UNSIGNED  NOT NULL,
  category   VARCHAR(50)   NOT NULL,
  spec       VARCHAR(255)  NOT NULL DEFAULT '',
  created_at TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO produk (name, price, category, spec) VALUES
  ('List C1 / Bambu',            25000,  'List Gypsum',  'Panjang 4m, motif bambu klasik'),
  ('Board Gypsum Elephant 9mm',  65000,  'Board Gypsum', 'Ketebalan 9mm, tahan lendut'),
  ('Jayaboard Sheetrock',        72000,  'Board Gypsum', 'Teknologi inti gipsum lebih ringan'),
  ('Cat Plafon Jota (Putih)',    145000, 'Cat',          'Isi 5kg, khusus interior plafon anti-jamur'),
  ('Baja Ringan Hollow 4x4',     32000,  'Hollow',       'Ketebalan 0.3mm, galvalum anti-karat');
