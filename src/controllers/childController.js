const { User, Group, Grade, Homework, Attendance } = require('../models');
const ApiError = require('../utils/ApiError');
const { ok } = require('../utils/response');
const { assertId, sameId } = require('../utils/query');
const access = require('../services/access');
const { attendanceStats, gradeStats } = require('../services/stats');
const { monthBalances, currentMonth } = require('../services/payments');

/** GET /api/children - ota-onaning farzandlari */
exports.list = async (req, res) => {
  const children = await User.find({ _id: { $in: req.user.children } }).select('firstName lastName phone isActive');
  ok(res, children);
};

/** GET /api/children/:id/summary - davomat, baholar, vazifalar, to'lov holati */
exports.summary = async (req, res) => {
  const id = assertId(req.params.id);
  access.assertParentOf(req, id);
  const child = await User.findById(id).select('firstName lastName phone center');
  if (!child) throw ApiError.notFound('Farzand topilmadi');

  const groups = await Group.find({ students: child._id, status: 'active' })
    .select('name days startTime endTime room teacher subjects')
    .populate('teacher', 'firstName lastName phone')
    .populate('subjects', 'name');
  const groupIds = groups.map((g) => g._id);

  const [attendance, recentAttendance, bySubject, recentGrades, homeworks, balances] = await Promise.all([
    attendanceStats({ student: child._id }, 'student'),
    Attendance.find({ student: child._id })
      .sort({ markedAt: -1 })
      .limit(10)
      .populate({ path: 'lesson', select: 'date topic subject', populate: { path: 'subject', select: 'name' } }),
    gradeStats({ student: child._id }, ['subject']),
    Grade.find({ student: child._id }).sort({ createdAt: -1 }).limit(10).populate('subject', 'name'),
    Homework.find({ group: { $in: groupIds }, dueDate: { $gte: new Date(Date.now() - 7 * 86400000) } })
      .sort({ dueDate: 1 })
      .limit(20)
      .populate('group', 'name'),
    monthBalances({ _id: { $in: groupIds } }, currentMonth(), (sid) => sameId(sid, child._id))
  ]);
  await Grade.populate(bySubject, { path: 'subject', select: 'name', model: 'Subject' });

  ok(res, {
    child,
    groups,
    attendance: { summary: attendance[0] || null, recent: recentAttendance },
    grades: { bySubject, recent: recentGrades },
    homeworks,
    payments: { month: currentMonth(), balances }
  });
};
