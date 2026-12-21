const mongoose = require('mongoose');
const ApiError = require('./ApiError');

/** ?page=2&limit=20 -> { page, limit, skip } (limit max 100) */
function paginate(query) {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || 20, 1), 100);
  return { page, limit, skip: (page - 1) * limit };
}

function isId(v) {
  return mongoose.isValidObjectId(v) && String(new mongoose.Types.ObjectId(String(v))) === String(v);
}

/** ObjectId ekanini tekshiradi, bo'lmasa 400 */
function assertId(v, name = 'id') {
  if (!isId(v)) throw ApiError.badRequest(`${name} noto'g'ri`);
  return String(v);
}

/** ?from=2026-12-01&to=2026-12-31 -> { $gte, $lte } yoki undefined */
function dateRange(from, to) {
  const r = {};
  if (from) r.$gte = new Date(from);
  if (to) {
    const d = new Date(to);
    d.setUTCHours(23, 59, 59, 999);
    r.$lte = d;
  }
  if (Object.values(r).some((d) => Number.isNaN(d.getTime()))) throw ApiError.badRequest("Sana noto'g'ri");
  return Object.keys(r).length ? r : undefined;
}

/** obj ichidan faqat ruxsat etilgan maydonlarni oladi */
function pick(obj = {}, keys) {
  const out = {};
  for (const k of keys) if (obj[k] !== undefined) out[k] = obj[k];
  return out;
}

const sameId = (a, b) => a != null && b != null && String(a._id || a) === String(b._id || b);
const includesId = (arr = [], id) => arr.some((x) => sameId(x, id));

module.exports = { paginate, isId, assertId, dateRange, pick, sameId, includesId };
