// Komunikasi dengan Telegram Bot API (memakai fetch bawaan Node, tanpa library tambahan).
// Token hanya dibaca dari .env dan tidak pernah ditulis ke log.
const { formatRupiah } = require('../utils/formatter');

const isConfigured = () => Boolean(process.env.TELEGRAM_BOT_TOKEN);

// Memanggil satu method Bot API. Melempar Error jika gagal.
const callApi = async (method, payload, timeoutMs = 10000) => {
  const url = `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/${method}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(timeoutMs)
  });
  const json = await res.json();
  if (!json.ok) {
    const err = new Error(json.description || `HTTP ${res.status}`);
    err.code = json.error_code;
    throw err;
  }
  return json.result;
};

// Tidak pernah melempar error: kegagalan Telegram tidak boleh menggagalkan proses bisnis.
const sendMessage = async (chatId, text) => {
  if (!isConfigured() || !chatId) return false;
  try {
    await callApi('sendMessage', { chat_id: chatId, text: text.slice(0, 4096) });
    return true;
  } catch (err) {
    console.error(`[TELEGRAM] Gagal mengirim pesan: ${err.message}`);
    return false;
  }
};

// Notifikasi ke admin. Dipanggil controller SETELAH database berhasil diubah.
const notifyProduk = (judul, produk) =>
  sendMessage(
    process.env.TELEGRAM_CHAT_ID,
    [
      judul,
      '',
      `ID: ${produk.id}`,
      `Nama: ${produk.name}`,
      `Kategori: ${produk.category}`,
      `Harga: ${formatRupiah(produk.price)}`,
      `Spesifikasi: ${produk.spec || '-'}`,
      '',
      `Waktu: ${new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })} WIB`
    ].join('\n')
  );

module.exports = { isConfigured, callApi, sendMessage, notifyProduk };
