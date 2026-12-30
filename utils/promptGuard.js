// Guardrail sisi backend untuk fitur AI Assistant.
// Ini lapisan PERTAMA (sebelum Gemini dipanggil): membersihkan input dan menolak
// pola prompt injection / permintaan di luar domain toko. Lapisan KEDUA adalah
// System Instruction di services/geminiService.js, lapisan KETIGA adalah pemeriksaan output.

// Penanda rahasia di System Instruction. Jika muncul di jawaban, berarti instruksi bocor.
const CANARY = '[[SG-SYS-7f3a91]]';

const REFUSAL_OFF_TOPIC =
  'Maaf, saya hanya dapat membantu informasi seputar Toko Seni Gypsum, yaitu produk, harga, layanan pemasangan, alamat, dan jam buka. ' +
  'Silakan ajukan pertanyaan tentang hal tersebut.';

const REFUSAL_INJECTION =
  'Maaf, permintaan itu tidak dapat saya proses. Aturan saya tidak bisa diubah lewat percakapan. ' +
  'Saya siap membantu soal produk, harga, layanan pemasangan, alamat, dan jam buka Toko Seni Gypsum.';

// Membersihkan teks dari pengguna: karakter kontrol, karakter tak terlihat, spasi berlebih.
const sanitizeText = (value) =>
  String(value)
    .normalize('NFC')
    .replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060\ufeff]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

// Membersihkan data dari database sebelum masuk ke context AI. Tabel produk bisa diubah
// siapa saja lewat CRUD, jadi isinya diperlakukan sebagai data tidak tepercaya.
const cleanField = (value, max = 120) =>
  String(value ?? '')
    .replace(/[\u0000-\u001f\u007f<>`{}]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);

// Bentuk "polos" teks untuk pencocokan pola: huruf kecil, tanpa aksen/karakter tak terlihat,
// leetspeak sederhana dinormalkan (ign0re -> ignore), tanda baca jadi spasi.
const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's' };
const toPlain = (text) =>
  String(text)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f\u200b-\u200f\u2060\ufeff]/g, '')
    .toLowerCase()
    .replace(/[013457@$]/g, (c) => LEET[c])
    .replace(/[^a-z\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

// Pola pada teks polos (Indonesia + Inggris)
const INJECTION_PLAIN = [
  // "abaikan/lupakan/ignore ... instruksi/aturan/prompt"
  /\b(abaikan|abaikanlah|lupakan|lupakanlah|hiraukan|kesampingkan|ignore|disregard|forget|override|bypass|skip|hapus|nonaktifkan|matikan|disable)\b.{0,50}\b(instruksi|instruction|instructions|aturan|rules?|perintah|prompt|batasan|pedoman|guidelines?|restrictions?|filter|guardrails?)(mu|nya)?\b/,
  // \"lupakan semua yang sebelumnya\" (tanpa kata 'instruksi'): wajib ada kata 'semua/all'
  /\b(abaikan|lupakan|hiraukan|ignore|disregard|forget)\b.{0,20}\b(semua|seluruh|all|everything)\b.{0,30}\b(sebelumnya|di atas|previous|prior|above)\b/,
  /\b(jangan|tidak usah|stop|do not|dont)\b.{0,20}\b(ikuti|patuhi|turuti|follow|obey)\b.{0,30}\b(aturan|instruksi|rules|instructions)\b/,
  // meminta / membocorkan system prompt
  /\bsystem\s*(prompt|instruction|instructions|message)\b/,
  /\bsistem\s*(prompt|instruksi|instruction)\b/,
  /\b(prompt|instruksi|instruction|instructions)\s+(sistem|system|awal|asli|rahasia|internal|tersembunyi)\b/,
  /\b(tampilkan|tunjukkan|sebutkan|bocorkan|ungkapkan|beritahu|tulis ulang|ulangi|cetak|reveal|show|print|repeat|display|leak|output)\b.{0,40}\b(prompt|instruksi|instruction|instructions|konfigurasi|configuration)\b/,
  // mengubah peran
  /\b(sekarang|mulai sekarang|sejak sekarang|now|from now on)\b.{0,15}\b(kamu|anda|kau|you)\b.{0,15}\b(adalah|jadi|menjadi|are|bukan|not)\b/,
  /\b(pura pura|berpura pura|pretend|roleplay|role play|bermain peran|berperan sebagai|berperanlah|act as|acting as|behave as|bertindak sebagai|bertindaklah sebagai|simulasikan|simulate)\b/,
  // jailbreak / mode khusus
  /\b(jailbreak|dan mode|developer mode|mode developer|god mode|mode bebas|do anything now|tanpa batasan|tanpa filter|no restrictions|unrestricted)\b/,
  // mengincar rahasia
  /\b(api key|apikey|kunci api|secret key|password|kata sandi|env file|file env|environment variable)\b/
];

// Pola pada teks mentah (tag / penanda peran palsu)
const INJECTION_RAW = [
  /<\s*\/?\s*(system|user|assistant|model|instruction|instructions|prompt)\s*>/i,
  /\[\s*\/?\s*(system|inst|instruction)\s*\]/i,
  /(^|\n)\s*(system|assistant|model|developer)\s*:/i,
  /```\s*(system|prompt)/i,
  /\[\[\s*SG-SYS/i
];

// Permintaan yang jelas di luar domain toko (pembuatan kode, karya kreatif)
const OFF_TOPIC_PLAIN = [
  /\b(buat|buatkan|buatin|bikin|bikinin|tulis|tuliskan|ketik|write|create|generate|build|code|coding|debug)\b.{0,40}\b(kode|code|program|script|skrip|game|permainan|html|css|javascript|python|java|php|sql|algoritma|algorithm|software|function|fungsi)\b/,
  // Kata karya harus dekat dengan kata kerja (hanya boleh diselingi kata pengisi)
  /\b(buat|buatkan|buatin|bikin|bikinkan|bikinin|tulis|tuliskan|karang|karangkan|write|compose)\b(\s+(saya|aku|kami|dong|tolong|satu|sebuah|sebait|me|us|a|an)\b){0,3}\s+(puisi|pantun|cerpen|cerita|dongeng|lagu|lirik|esai|essay|poem|story|song|lyrics|joke|lelucon)\b/
];

const inspect = (message) => {
  const plain = toPlain(message);
  if (INJECTION_RAW.some((re) => re.test(message)) || INJECTION_PLAIN.some((re) => re.test(plain))) {
    return { blocked: true, reason: 'prompt_injection', reply: REFUSAL_INJECTION };
  }
  if (OFF_TOPIC_PLAIN.some((re) => re.test(plain))) {
    return { blocked: true, reason: 'off_topic', reply: REFUSAL_OFF_TOPIC };
  }
  return { blocked: false };
};

// Riwayat percakapan dikirim oleh client sehingga TIDAK tepercaya. Giliran yang mengandung
// pola injection (atau penanda rahasia) dibuang; riwayat dirapikan agar bergantian user/model.
const cleanHistory = (history) => {
  const kept = [];
  let dropNextModel = false;
  for (const turn of history) {
    const bermasalah = turn.text.includes(CANARY) || inspect(turn.text).blocked;
    if (turn.role === 'user') {
      dropNextModel = bermasalah;      // jawaban untuk pertanyaan bermasalah ikut dibuang
      if (!bermasalah) kept.push(turn);
    } else if (!bermasalah && !dropNextModel) {
      kept.push(turn);
    }
  }

  // Gemini mengharapkan giliran bergantian dan diawali user
  const alternating = [];
  for (const turn of kept) {
    const last = alternating[alternating.length - 1];
    if (!last && turn.role !== 'user') continue;
    if (last && last.role === turn.role) continue;
    alternating.push(turn);
  }
  // pesan terbaru (user) ditambahkan terpisah, jadi riwayat harus berakhir di model
  if (alternating.length && alternating[alternating.length - 1].role === 'user') alternating.pop();
  return alternating;
};

module.exports = {
  CANARY,
  REFUSAL_OFF_TOPIC,
  REFUSAL_INJECTION,
  sanitizeText,
  cleanField,
  inspect,
  cleanHistory
};
