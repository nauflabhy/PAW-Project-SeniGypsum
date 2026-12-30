// Validasi input produk. Dipakai oleh controller sebelum data dikirim ke model.
const MAX_PRICE = 1000000000;

/**
 * Memvalidasi dan merapikan data produk dari client.
 * @param {Object} body - isi request (name, price, category, spec).
 * @returns {{errors: string[], data: Object}} errors kosong berarti data valid.
 */
const validateProduk = (body) => {
  const src = body && typeof body === 'object' ? body : {};
  const errors = [];

  const name = typeof src.name === 'string' ? src.name.trim() : '';
  const category = typeof src.category === 'string' ? src.category.trim() : '';
  const spec = typeof src.spec === 'string' ? src.spec.trim() : '';
  const rawPrice = typeof src.price === 'string' ? src.price.trim() : src.price;
  const price = rawPrice === '' || rawPrice === null || rawPrice === undefined ? NaN : Number(rawPrice);

  if (!name) errors.push('Nama produk wajib diisi.');
  else if (name.length > 100) errors.push('Nama produk maksimal 100 karakter.');

  if (!category) errors.push('Kategori wajib diisi.');
  else if (category.length > 50) errors.push('Kategori maksimal 50 karakter.');

  if (!Number.isInteger(price) || price < 0 || price > MAX_PRICE) {
    errors.push('Harga harus berupa bilangan bulat 0 - 1.000.000.000.');
  }

  if (spec.length > 255) errors.push('Spesifikasi maksimal 255 karakter.');

  return { errors, data: { name, price, category, spec } };
};

// ID dari URL harus bilangan bulat positif
const parseId = (value) => {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
};

module.exports = { validateProduk, parseId };
