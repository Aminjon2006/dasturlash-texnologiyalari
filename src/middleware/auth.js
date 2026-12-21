const jwt = require('jsonwebtoken');
const { User } = require('../models');
const ApiError = require('../utils/ApiError');
const { permissionsOf } = require('../config/roles');

/**
 * JWT tekshiruvi. Muvaffaqiyatli bo'lsa:
 *   req.user  - foydalanuvchi hujjati
 *   req.perms - ruxsatlar to'plami (Set)
 *   req.can(p) - ruxsat bormi
 */
module.exports = async function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const [type, token] = header.split(' ');
  if (type !== 'Bearer' || !token) throw ApiError.unauthorized();

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    throw ApiError.unauthorized("Token yaroqsiz yoki muddati o'tgan");
  }

  const user = await User.findById(payload.id);
  if (!user) throw ApiError.unauthorized('Foydalanuvchi topilmadi');
  if (!user.isActive) throw ApiError.forbidden('Hisobingiz bloklangan');

  req.user = user;
  req.perms = permissionsOf(user.roles);
  req.isSuper = req.perms.has('*');
  req.can = (p) => req.isSuper || req.perms.has(p);
  next();
};
