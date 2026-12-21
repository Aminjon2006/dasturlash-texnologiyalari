const { Homework, Lesson } = require('../models');
const ApiError = require('../utils/ApiError');
const { ok } = require('../utils/response');
const { pick, assertId, includesId, sameId, paginate } = require('../utils/query');
const access = require('../services/access');
const notify = require('../services/notify');

/** GET /api/homeworks?group=&upcoming=true */
exports.list = async (req, res) => {
  const ids = await access.visibleGroupIds(req);
  const filter = { group: { $in: ids } };
  if (req.query.group) {
    const g = assertId(req.query.group, 'group');
    if (!includesId(ids, g)) throw ApiError.forbidden("Bu guruhga ruxsat yo'q");
    filter.group = g;
  }
  if (req.query.lesson) filter.lesson = assertId(req.query.lesson, 'lesson');
  if (req.query.upcoming === 'true') filter.dueDate = { $gte: new Date(new Date().setUTCHours(0, 0, 0, 0)) }; // bugungi muddat ham kiradi

  const { page, limit, skip } = paginate(req.query);
  const [items, total] = await Promise.all([
    Homework.find(filter)
      .sort({ dueDate: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('group', 'name')
      .populate('createdBy', 'firstName lastName'),
    Homework.countDocuments(filter)
  ]);
  ok(res, items, 200, { page, limit, total });
};

exports.get = async (req, res) => {
  assertId(req.params.id);
  const hw = await Homework.findById(req.params.id).populate('createdBy', 'firstName lastName');
  if (!hw) throw ApiError.notFound('Uyga vazifa topilmadi');
  const group = await access.loadGroup(req, hw.group);
  await access.assertCanSeeGroup(req, group);
  ok(res, hw);
};

/** POST /api/homeworks { group, lesson?, title, description?, dueDate? } - faqat matn */
exports.create = async (req, res) => {
  const group = await access.loadGroup(req, req.body.group);
  await access.assertTeachesGroup(req, group);
  if (req.body.lesson) {
    assertId(req.body.lesson, 'lesson');
    const lesson = await Lesson.findById(req.body.lesson);
    if (!lesson || !sameId(lesson.group, group._id)) throw ApiError.badRequest('Dars bu guruhga tegishli emas');
  }
  const hw = await Homework.create({
    ...pick(req.body, ['lesson', 'title', 'description', 'dueDate']),
    group: group._id,
    createdBy: req.user._id
  });
  await notify.toUsers(group.students, { type: 'announcement', message: `Yangi uyga vazifa: ${hw.title}`, link: `/homeworks/${hw._id}` });
  ok(res, hw, 201);
};

async function loadOwn(req) {
  assertId(req.params.id);
  const hw = await Homework.findById(req.params.id);
  if (!hw) throw ApiError.notFound('Uyga vazifa topilmadi');
  await access.loadGroup(req, hw.group);
  if (!access.isCenterStaff(req) && !sameId(hw.createdBy, req.user._id)) throw ApiError.forbidden('Bu vazifa sizniki emas');
  return hw;
}

exports.update = async (req, res) => {
  const hw = await loadOwn(req);
  Object.assign(hw, pick(req.body, ['title', 'description', 'dueDate']));
  ok(res, await hw.save());
};

exports.remove = async (req, res) => {
  const hw = await loadOwn(req);
  await hw.deleteOne();
  ok(res, { message: "Uyga vazifa o'chirildi" });
};
