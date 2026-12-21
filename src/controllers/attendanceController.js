const { Attendance } = require('../models');
const ApiError = require('../utils/ApiError');
const { ok } = require('../utils/response');
const { assertId, dateRange, paginate, includesId } = require('../utils/query');
const access = require('../services/access');
const { attendanceStats, oid } = require('../services/stats');

async function buildFilter(req, base) {
  const filter = { ...base };
  if (req.query.group) filter.group = oid(assertId(req.query.group, 'group'));
  const range = dateRange(req.query.from, req.query.to);
  if (range) filter.markedAt = range;
  return filter;
}

/** GET /api/attendance/me?group=&from=&to= - o'z davomati va foizi */
exports.me = async (req, res) => {
  const filter = await buildFilter(req, { student: req.user._id });
  const [records, stats] = await Promise.all([
    Attendance.find(filter)
      .sort({ markedAt: -1 })
      .limit(200)
      .populate({ path: 'lesson', select: 'date topic subject', populate: { path: 'subject', select: 'name' } })
      .populate('group', 'name'),
    attendanceStats(filter, 'student')
  ]);
  ok(res, { summary: stats[0] || null, records });
};

/** GET /api/attendance?group=&student=&from=&to= - xodim, rahbar va o'qituvchi uchun */
exports.list = async (req, res) => {
  const filter = await buildFilter(req, {});
  if (!access.canViewAll(req)) {
    const ids = await access.visibleGroupIds(req);
    if (filter.group && !includesId(ids, filter.group)) throw ApiError.forbidden("Bu guruhga ruxsat yo'q");
    if (!filter.group) filter.group = { $in: ids };
  } else if (!req.isSuper || req.centerId) {
    const ids = await access.visibleGroupIds(req);
    if (!filter.group) filter.group = { $in: ids };
    else if (!includesId(ids, filter.group)) throw ApiError.notFound('Guruh topilmadi');
  }
  if (req.query.student) filter.student = oid(assertId(req.query.student, 'student'));
  if (req.query.status) filter.status = req.query.status;

  const { page, limit, skip } = paginate({ limit: 50, ...req.query });
  const [items, total] = await Promise.all([
    Attendance.find(filter)
      .sort({ markedAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('student', 'firstName lastName')
      .populate('lesson', 'date topic')
      .populate('group', 'name'),
    Attendance.countDocuments(filter)
  ]);
  ok(res, items, 200, { page, limit, total });
};
