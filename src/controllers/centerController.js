const { Center } = require('../models');
const ApiError = require('../utils/ApiError');
const { ok } = require('../utils/response');
const { pick, assertId, sameId } = require('../utils/query');

const FIELDS = ['name', 'address', 'phone', 'logo', 'isActive'];

/** GET /api/centers - Super Admin hammasini, qolganlar o'z markazini ko'radi */
exports.list = async (req, res) => {
  const filter = req.isSuper ? {} : { _id: req.user.center };
  ok(res, await Center.find(filter).sort({ createdAt: -1 }));
};

exports.get = async (req, res) => {
  assertId(req.params.id);
  if (!req.isSuper && !sameId(req.params.id, req.user.center)) throw ApiError.notFound('Markaz topilmadi');
  const center = await Center.findById(req.params.id);
  if (!center) throw ApiError.notFound('Markaz topilmadi');
  ok(res, center);
};

/** POST /api/centers - faqat Super Admin (center.manage) */
exports.create = async (req, res) => {
  ok(res, await Center.create(pick(req.body, FIELDS)), 201);
};

exports.update = async (req, res) => {
  assertId(req.params.id);
  const center = await Center.findByIdAndUpdate(req.params.id, pick(req.body, FIELDS), {
    returnDocument: 'after',
    runValidators: true
  });
  if (!center) throw ApiError.notFound('Markaz topilmadi');
  ok(res, center);
};
