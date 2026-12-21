const jwt = require('jsonwebtoken');
const { User } = require('../models');
const ApiError = require('../utils/ApiError');
const { ok } = require('../utils/response');

const signToken = (user) =>
  jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

/** POST /api/auth/login  { login: email yoki telefon, password } */
exports.login = async (req, res) => {
  const { login, password } = req.body;
  const value = String(login).trim();
  const user = await User.findOne(value.includes('@') ? { email: value.toLowerCase() } : { phone: value }).select(
    '+passwordHash'
  );
  if (!user || !(await user.checkPassword(password))) throw ApiError.unauthorized("Login yoki parol noto'g'ri");
  if (!user.isActive) throw ApiError.forbidden('Hisobingiz bloklangan');

  user.lastLogin = new Date();
  await user.save();

  ok(res, { token: signToken(user), user: { ...user.toJSON(), permissions: user.permissions() } });
};

/** GET /api/auth/me */
exports.me = async (req, res) => {
  await req.user.populate([
    { path: 'center', select: 'name logo' },
    { path: 'subjects', select: 'name' },
    { path: 'children', select: 'firstName lastName' }
  ]);
  ok(res, { ...req.user.toJSON(), permissions: req.user.permissions() });
};

/** PATCH /api/auth/password  { currentPassword, newPassword } */
exports.changePassword = async (req, res) => {
  const user = await User.findById(req.user._id).select('+passwordHash');
  if (!(await user.checkPassword(req.body.currentPassword))) throw ApiError.badRequest("Joriy parol noto'g'ri");
  await user.setPassword(req.body.newPassword);
  await user.save();
  ok(res, { message: "Parol o'zgartirildi" });
};

/** POST /api/auth/logout - JWT stateless, token klient tomonda o'chiriladi */
exports.logout = async (req, res) => ok(res, { message: 'Tizimdan chiqildi' });
