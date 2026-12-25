// Penerima command Telegram dengan Long Polling (getUpdates).
const telegram = require('./telegramService');
const ProductModel = require('../models/productModel');
const { formatRupiah } = require('../utils/formatter');
const { parseId } = require('../utils/validator');

const BANTUAN = [
  'Bot Admin Toko Seni Gypsum',
  '',
  '/produk - daftar semua produk',
  '/cari <kata> - cari nama atau kategori',
  '/detail <id> - detail satu produk',
  '/ringkasan - jumlah produk per kategori',
  '/help - bantuan'
].join('\n');

const baris = (p) => `#${p.id} ${p.name} - ${formatRupiah(p.price)}`;

// Menentukan balasan untuk satu command (data diambil langsung dari database)
const buatBalasan = async (command, argumen) => {
  switch (command) {
    case '/start':
    case '/help':
      return BANTUAN;

    case '/produk': {
      const data = await ProductModel.getAll();
      if (!data.length) return 'Belum ada produk.';
      return [`DAFTAR PRODUK (${data.length})`, '', ...data.map(baris)].join('\n');
    }

    case '/cari': {
      if (!argumen) return 'Format: /cari <kata>. Contoh: /cari board';
      const kata = argumen.toLowerCase();
      const hasil = (await ProductModel.getAll()).filter((p) =>
        `${p.name} ${p.category}`.toLowerCase().includes(kata)
      );
      if (!hasil.length) return `Tidak ada produk yang cocok dengan "${argumen}".`;
      return [`HASIL PENCARIAN (${hasil.length})`, '', ...hasil.map(baris)].join('\n');
    }

    case '/detail': {
      const id = parseId(argumen);
      if (!id) return 'Format: /detail <id>. Contoh: /detail 1';
      const p = await ProductModel.getById(id);
      if (!p) return `Produk dengan ID ${id} tidak ditemukan.`;
      return [baris(p), `Kategori: ${p.category}`, `Spesifikasi: ${p.spec || '-'}`].join('\n');
    }

    case '/ringkasan': {
      const data = await ProductModel.getAll();
      const jumlah = {};
      for (const p of data) jumlah[p.category] = (jumlah[p.category] || 0) + 1;
      return [
        'RINGKASAN PRODUK',
        '',
        ...Object.entries(jumlah).map(([k, n]) => `${k}: ${n}`),
        '',
        `Total: ${data.length} produk`
      ].join('\n');
    }

    default:
      return 'Command tidak dikenal. Ketik /help.';
  }
};

const handleMessage = async (message) => {
  if (!message?.text?.startsWith('/')) return;
  const chatId = String(message.chat.id);

  // Semua command bersifat administratif: hanya chat admin yang dilayani
  if (chatId !== process.env.TELEGRAM_CHAT_ID) {
    await telegram.sendMessage(chatId, `Akses ditolak. Chat ID Anda: ${chatId}`);
    return;
  }

  const [kata, ...sisa] = message.text.trim().split(/\s+/);
  const command = kata.split('@')[0].toLowerCase(); // /produk@NamaBot -> /produk

  let balasan;
  try {
    balasan = await buatBalasan(command, sisa.join(' '));
  } catch (err) {
    console.error(`[TELEGRAM] Gagal memproses ${command}: ${err.message}`);
    balasan = 'Gagal mengambil data. Pastikan database berjalan.';
  }
  await telegram.sendMessage(chatId, balasan);
};

let berjalan = false; // mencegah dua loop polling dalam satu proses

const startPolling = async () => {
  if (berjalan || !telegram.isConfigured()) return;
  berjalan = true;
  let offset = 0;

  while (berjalan) {
    try {
      const updates = await telegram.callApi(
        'getUpdates',
        { offset, timeout: 30, allowed_updates: ['message'] },
        40000
      );
      for (const update of updates) {
        offset = update.update_id + 1; // tandai update sudah diproses
        await handleMessage(update.message);
      }
    } catch (err) {
      console.error(`[TELEGRAM] Polling gagal: ${err.message}`);
      if (err.code === 409) console.error('[TELEGRAM] Ada proses polling lain / webhook aktif untuk token ini.');
      if (err.code === 401) {
        berjalan = false;
        console.error('[TELEGRAM] Token tidak valid. Polling dihentikan.');
        break;
      }
      await new Promise((r) => setTimeout(r, 5000));
    }
  }
};

module.exports = { startPolling, handleMessage };
