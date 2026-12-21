const { User, Subject, Group } = require('../models');
const ApiError = require('../utils/ApiError');
const { ok } = require('../utils/response');
const { pick, paginate, assertId, sameId } = require('../utils/query');
const { loadUser } = require('../services/access');
const audit = require('../services/audit');

const PRIVILEGED = ['SUPER_ADMIN', 'ADMIN']; // bu rollarni faqat Super Admin bera oladi
const escapeRe = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Id lar ro'yxati shu markazga tegishli ekanini tekshiradi */
async function checkRefs(Model, ids, centerId, label, extra = {}) {
  if (!ids?.length) return [];
  ids.forEach((id) => assertId(id, label));
  const count = await Model.countDocuments({ _id: { $in: ids }, center: centerId, ...extra });
  if (count !== new Set(ids.map(String)).size) throw ApiError.badRequest(`${label}: markazda topilmadi`);
  return ids;
}

/** Ota-ona <-> farzand bog'lanishini ikki tomonda bir xil saqlaydi */
async function syncFamily(user, oldParents = [], oldChildren = []) {
  const diff = (a, b) => a.filter((x) => !b.some((y) => sameId(x, y)));
  const parents = user.parents || [];
  const children = user.children || [];
  await Promise.all([
    User.updateMany({ _id: { $in: diff(parents, oldParents) } }, { $addToSet: { children: user._id } }),
    User.updateMany({ _id: { $in: diff(oldParents, parents) } }, { $pull: { children: user._id } }),
    User.updateMany({ _id: { $in: diff(children, oldChildren) } }, { $addToSet: { parents: user._id } }),
    User.updateMany({ _id: { $in: diff(oldChildren, children) } }, { $pull: { parents: user._id } })
  ]);
}

async function validateRelations(data, centerId) {
  await checkRefs(Subject, data.subjects, centerId, 'subjects');
  await checkRefs(User, data.parents, centerId, 'parents', { roles: 'PARENT' });
  await checkRefs(User, data.children, centerId, 'children', { roles: 'STUDENT' });
}

/** GET /api/users?role=STUDENT&search=ali&group=...&active=true&page=1&limit=20 */
exports.list = async (req, res) => {
  const filter = req.centerFilter();
  if (req.query.role) filter.roles = req.query.role;
  if (req.query.active !== undefined) filter.isActive = req.query.active === 'true';
  if (req.query.subject) filter.subjects = assertId(req.query.subject, 'subject');
  if (req.query.search) {
    const re = { $regex: escapeRe(req.query.search), $options: 'i' };
    filter.$or = [{ firstName: re }, { lastName: re }, { phone: re }, { email: re }];
  }
  if (req.query.group) {
    const group = await Group.findOne({ _id: assertId(req.query.group, 'group'), ...req.centerFilter() });
    filter._id = { $in: group ? group.students : [] };
  }

  const { page, limit, skip } = paginate(req.query);
  const [items, total] = await Promise.all([
    User.find(filter).sort({ lastName: 1, firstName: 1 }).skip(skip).limit(limit).populate('subjects', 'name'),
    User.countDocuments(filter)
  ]);
  ok(res, items, 200, { page, limit, total });
};

exports.get = async (req, res) => {
  const user = await loadUser(req, req.params.id);
  await user.populate([
    { path: 'subjects', select: 'name' },
    { path: 'parents', select: 'firstName lastName phone' },
    { path: 'children', select: 'firstName lastName phone' }
  ]);
  const groups = await Group.find({ $or: [{ students: user._id }, { teacher: user._id }] }).select('name status');
  ok(res, { ...user.toJSON(), groups });
};

/** POST /api/users - rol faqat yaratishda beriladi */
exports.create = async (req, res) => {
  const data = pick(req.body, ['firstName', 'lastName', 'phone', 'email', 'roles', 'subjects', 'parents', 'children']);
  const roles = [...new Set(data.roles || [])];
  if (!req.isSuper && roles.some((r) => PRIVILEGED.includes(r)))
    throw ApiError.forbidden('ADMIN yoki SUPER_ADMIN rolini faqat Super Admin bera oladi');

  if (roles.includes('SUPER_ADMIN')) {
    data.center = null;
  } else {
    data.center = req.isSuper ? req.requireCenter() : req.user.center;
    await validateRelations(data, data.center);
  }
  data.roles = roles;

  const user = new User(data);
  await user.setPassword(req.body.password);
  await user.save();
  await syncFamily(user);

  await audit.log(req, { action: 'user.create', entity: 'User', entityId: user._id, after: { ...user.toJSON() } });
  ok(res, user, 201);
};

/** PATCH /api/users/:id - ma'lumot, fanlar, oila, bloklash (isActive). Rol o'zgarmaydi. */
exports.update = async (req, res) => {
  const user = await loadUser(req, req.params.id);
  if (user.roles.includes('SUPER_ADMIN') && !req.isSuper) throw ApiError.forbidden();
  if (user.roles.includes('ADMIN') && !req.isSuper && !sameId(user._id, req.user._id))
    throw ApiError.forbidden("Boshqa adminni faqat Super Admin tahrirlaydi");

  const data = pick(req.body, ['firstName', 'lastName', 'phone', 'email', 'subjects', 'parents', 'children', 'isActive']);
  if (data.isActive === false && sameId(user._id, req.user._id)) throw ApiError.badRequest("O'zingizni bloklay olmaysiz");
  // Bo'shatilgan email/telefon bazadan o'chiriladi (unique+sparse indeksga null tushmasin)
  for (const k of ['email', 'phone']) if (k in data && !data[k]) data[k] = undefined;
  await validateRelations(data, user.center);

  const before = user.toJSON();
  const oldParents = [...user.parents];
  const oldChildren = [...user.children];
  Object.assign(user, data);
  if (!user.email && !user.phone) throw ApiError.badRequest('Email yoki telefon kerak');
  await user.save();
  if (data.parents || data.children) await syncFamily(user, oldParents, oldChildren);

  await audit.log(req, {
    action: data.isActive === false ? 'user.block' : 'user.edit',
    entity: 'User',
    entityId: user._id,
    before,
    after: user.toJSON()
  });
  ok(res, user);
};

/** POST /api/users/:id/reset-password { password } */
exports.resetPassword = async (req, res) => {
  const user = await loadUser(req, req.params.id);
  if (user.roles.includes('SUPER_ADMIN') && !req.isSuper) throw ApiError.forbidden();
  await user.setPassword(req.body.password);
  await user.save();
  await audit.log(req, { action: 'user.reset_password', entity: 'User', entityId: user._id });
  ok(res, { message: 'Parol yangilandi' });
};
