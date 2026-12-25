import { createRequire } from 'node:module';
import request from 'supertest';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const require = createRequire(import.meta.url);
const app = require('../../app.js');
const Produk = require('../../models/produk.js');
const bot = require('../../services/telegramBot.js');

const contoh = { id: 1, name: 'List C1', price: 25000, category: 'List Gypsum', spec: '4m' };
const kirim = () => fetchPalsu.mock.calls.map(([, o]) => JSON.parse(o.body));
let fetchPalsu;

beforeEach(() => {
  vi.stubEnv('TELEGRAM_BOT_TOKEN', 'token-tes');
  vi.stubEnv('TELEGRAM_CHAT_ID', '111');
  fetchPalsu = vi.fn().mockResolvedValue({ json: async () => ({ ok: true, result: {} }) });
  vi.stubGlobal('fetch', fetchPalsu);
  vi.spyOn(Produk, 'create').mockResolvedValue({ id: 1 });
  vi.spyOn(Produk, 'findByPk').mockResolvedValue(contoh);
  vi.spyOn(Produk, 'findAll').mockResolvedValue([contoh]);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it('mengirim notifikasi setelah produk berhasil dibuat', async () => {
  await request(app).post('/api/produk').send(contoh).expect(201);
  expect(kirim()[0]).toMatchObject({ chat_id: '111' });
  expect(kirim()[0].text).toContain('PRODUK BARU');
});

it('tidak mengirim notifikasi jika data tidak valid', async () => {
  await request(app).post('/api/produk').send({}).expect(400);
  expect(fetchPalsu).not.toHaveBeenCalled();
});

it('produk tetap tersimpan walau Telegram gagal', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  fetchPalsu.mockRejectedValue(new Error('jaringan putus'));
  await request(app).post('/api/produk').send(contoh).expect(201);
});

it('/produk membalas data dari database untuk admin', async () => {
  await bot.handleMessage({ text: '/produk', chat: { id: 111 } });
  expect(kirim()[0].text).toContain('List C1');
});

it('menolak command dari chat selain admin', async () => {
  await bot.handleMessage({ text: '/produk', chat: { id: 999 } });
  expect(kirim()[0].text).toContain('Akses ditolak');
  expect(Produk.findAll).not.toHaveBeenCalled();
});
