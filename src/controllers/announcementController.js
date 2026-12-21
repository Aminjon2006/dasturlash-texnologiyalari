const { Announcement, User, Group } = require('../models');
const ApiError = require('../utils/ApiError');
const { ok } = require('../utils/response');
const { assertId, includesId, sameId, paginate } = require('../utils/query');
const access = require('../services/access');
const notify = require('../services/notify');

/** GET /api/announcements?group= - markaz e'lonlari + o'z guruhlari e'lonlari */
exports.list = async (req, res) => {
  const filter = req.centerFilter();
  if (!access.canViewAll(req)) {
    const ids = await access.visibleGroupIds(req);
    filter.$or = [{ group: null }, { group: { $in: ids } }];
    if (req.query.group && !includesId(ids, req.query.group)) throw ApiError.forbidden("Bu guruhga ruxsat yo'q");
  }
  if (req.query.group) filter.group = assertId(req.query.group, 'group');
  if (req.query.scope === 'center') filter.group = null;

  const { page, limit, skip } = paginate(req.query);
  const [items, total] = await Promise.all([
    Announcement.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('author', 'firstName lastName')
      .populate('group', 'name'),
    Announcement.countDocuments(filter)
  ]);
  ok(res, items, 200, { page, limit, total });
};

/**
 * POST /api/announcements { title, body, group? }
 *  - group berilmasa: butun markazga (faqat Admin/Manager)
 *  - group berilsa: o'qituvchi yoki sardor faqat o'z guruhiga
 */
exports.create = async (req, res) => {
  let group = null;
  let recipients;

  if (req.body.group) {
    group = await access.loadGroup(req, req.body.group);
    const mine = sameId(group.leader, req.user._id) || (req.can('lesson.manage') && (await access.teachesGroup(req, group)));
    if (!access.isCenterStaff(req) && !mine) throw ApiError.forbidden("Faqat o'z guruhingizga e'lon yubora olasiz");
    const students = await User.find({ _id: { $in: group.students } }).select('parents');
    recipients = [...group.students, ...students.flatMap((s) => s.parents), group.teacher];
  } else {
    if (!access.isCenterStaff(req)) throw ApiError.forbidden("Markaz bo'yicha e'lonni faqat admin yoki menejer yuboradi");
    req.requireCenter();
    recipients = await User.distinct('_id', { center: req.centerId, isActive: true });
  }

  const ann = await Announcement.create({
    center: group ? group.center : req.centerId,
    group: group ? group._id : null,
    title: req.body.title,
    body: req.body.body,
    author: req.user._id
  });
  await notify.toUsers(recipients.filter((id) => !sameId(id, req.user._id)), {
    type: 'announcement',
    message: ann.title,
    link: `/announcements/${ann._id}`
  });
  ok(res, ann, 201);
};

exports.get = async (req, res) => {
  assertId(req.params.id);
  const ann = access.assertSameCenter(req, await Announcement.findById(req.params.id), "E'lon topilmadi");
  if (ann.group && !access.canViewAll(req)) {
    const group = await Group.findById(ann.group);
    await access.assertCanSeeGroup(req, group);
  }
  await ann.populate('author', 'firstName lastName');
  ok(res, ann);
};
