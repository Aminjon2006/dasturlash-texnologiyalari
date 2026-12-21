const ApiError = require('../utils/ApiError');
const { isId } = require('../utils/query');

/**
 * Markaz bo'yicha filtr. Har bir so'rov uchun req.centerId ni belgilaydi:
 *  - oddiy foydalanuvchi: o'z markazi (o'zgartirib bo'lmaydi)
 *  - SUPER_ADMIN: ?center=... yoki body.center (berilmasa null = barcha markazlar)
 *
 * req.centerFilter() -> { center: id } yoki {} (super admin, markaz tanlanmagan)
 * req.requireCenter() -> markaz id si, bo'lmasa 400
 */
module.exports = function center(req, res, next) {
  if (req.isSuper) {
    const c = (req.query && req.query.center) || (req.body && req.body.center);
    if (c && !isId(c)) throw ApiError.badRequest("center noto'g'ri");
    req.centerId = c ? String(c) : null;
  } else {
    if (!req.user.center) throw ApiError.forbidden('Foydalanuvchi markazga biriktirilmagan');
    req.centerId = String(req.user.center);
  }

  req.centerFilter = () => (req.centerId ? { center: req.centerId } : {});
  req.requireCenter = () => {
    if (!req.centerId) throw ApiError.badRequest('Markazni tanlang (center)');
    return req.centerId;
  };
  next();
};
