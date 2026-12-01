import { createRequire } from 'node:module';
import { expect, it } from 'vitest';

const require = createRequire(import.meta.url);
const { parseId, validateProduk } = require('../../utils/validator.js');
const produkValid = {
  name: 'Gypsum Board 12mm',
  price: 85000,
  category: 'Board Gypsum',
  spec: 'Ketebalan 12mm'
};

it('menerima data produk yang valid', () => {
  expect(validateProduk(produkValid)).toEqual({
    errors: [],
    data: produkValid
  });
});

it('menolak harga produk yang negatif', () => {
  const hasil = validateProduk({ ...produkValid, price: -1000 });

  expect(hasil.errors).toContain(
    'Harga harus berupa bilangan bulat 0 - 1.000.000.000.'
  );
});

it('mengubah ID yang valid menjadi angka', () => {
  expect(parseId('12')).toBe(12);
});

it('menolak ID negatif', () => {
  expect(parseId('-1')).toBeNull();
});