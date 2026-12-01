import { createRequire } from 'node:module';
import request from 'supertest';
import { afterEach, it, vi } from 'vitest';
import { produkContoh } from '../fixtures/products.mjs';

const require = createRequire(import.meta.url);
const app = require('../../app.js');
const Produk = require('../../models/produk.js');

afterEach(() => vi.restoreAllMocks());

it('mengembalikan 200 jika produk ditemukan', async () => {
  vi.spyOn(Produk, 'findByPk').mockResolvedValue(produkContoh);

  await request(app).get('/api/produk/1').expect(200, {
    status: 'success',
    data: produkContoh
  });
});

it('mengembalikan 404 jika produk tidak ditemukan', async () => {
  vi.spyOn(Produk, 'findByPk').mockResolvedValue(null);

  await request(app).get('/api/produk/999').expect(404, {
    status: 'error',
    message: 'Produk dengan ID 999 tidak ditemukan.'
  });
});