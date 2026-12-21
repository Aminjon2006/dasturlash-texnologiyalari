const { Subject, User } = require('../models');
const { ok } = require('../utils/response');
const { pick } = require('../utils/query');
const { assertSameCenter } = require('../services/access');

/** GET /api/subjects?active=true&search=mat */
exports.list = async (req, res) => {
  const filter = req.centerFilter();
  if (req.query.active !== undefined) filter.isActive = req.query.active === 'true';
  if (req.query.search) filter.name = { $regex: String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
  ok(res, await Subject.find(filter).sort({ name: 1 }));
};

/** GET /api/subjects/:id - fan va unga biriktirilgan o'qituvchilar */
exports.get = async (req, res) => {
  const subject = assertSameCenter(req, await Subject.findById(req.params.id), 'Fan topilmadi');
  const teachers = await User.find({ subjects: subject._id, roles: 'TEACHER' }).select('firstName lastName phone');
  ok(res, { ...subject.toObject(), teachers });
};

exports.create = async (req, res) => {
  const data = pick(req.body, ['name', 'description', 'isActive']);
  data.center = req.requireCenter();
  ok(res, await Subject.create(data), 201);
};

exports.update = async (req, res) => {
  const subject = assertSameCenter(req, await Subject.findById(req.params.id), 'Fan topilmadi');
  Object.assign(subject, pick(req.body, ['name', 'description', 'isActive']));
  ok(res, await subject.save());
};
