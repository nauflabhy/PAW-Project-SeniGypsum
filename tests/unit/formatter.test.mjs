import { createRequire } from 'node:module';
import { expect, it } from 'vitest';

const require = createRequire(import.meta.url);
const { formatRupiah } = require('../../utils/formatter.js');

it('memformat angka ke Rupiah', () => {
  expect(formatRupiah(85000)).toBe('Rp 85.000');
});

it('mengembalikan Rp 0 jika input bukan angka', () => {
  expect(formatRupiah('85000')).toBe('Rp 0');
});