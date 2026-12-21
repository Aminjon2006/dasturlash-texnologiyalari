const { Group, User, Subject } = require('../models');
const ApiError = require('../utils/ApiError');
const { assertId, dateRange } = require('../utils/query');
const { attendanceStats, gradeStats, oid } = require('./stats');

/** Hisobot uchun guruhlar ro'yxati (markaz bo'yicha) va umumiy filtr */
async function scope(req) {
  const gFilter = req.centerFilter();
  if (req.query.group) gFilter._id = assertId(req.query.group, 'group');
  const groups = await Group.find(gFilter).select('_id name');
  if (req.query.group && !groups.length) throw ApiError.notFound('Guruh topilmadi');
  return { groups, groupIds: groups.map((g) => g._id) };
}

async function attachStudents(rows, key = '_id') {
  const users = await User.find({ _id: { $in: rows.map((r) => r[key]) } }).select('firstName lastName');
  const map = new Map(users.map((u) => [String(u._id), u]));
  return rows.map((r) => {
    const u = map.get(String(r[key]));
    return { ...r, [key]: undefined, studentId: r[key], student: u ? `${u.firstName} ${u.lastName}` : "O'chirilgan" };
  });
}

async function attendanceReport(req) {
  const { groupIds } = await scope(req);
  const match = { group: { $in: groupIds } };
  const range = dateRange(req.query.from, req.query.to);
  if (range) match.markedAt = range;

  const [students, byGroup] = await Promise.all([attendanceStats(match, 'student'), attendanceStats(match, 'group')]);
  const groups = await Group.find({ _id: { $in: byGroup.map((g) => g._id) } }).select('name');
  const gName = new Map(groups.map((g) => [String(g._id), g.name]));
  return {
    students: (await attachStudents(students)).sort((a, b) => (b.percent ?? -1) - (a.percent ?? -1)),
    groups: byGroup.map((g) => ({ ...g, group: gName.get(String(g._id)) }))
  };
}

async function gradesReport(req) {
  const { groupIds } = await scope(req);
  const match = { group: { $in: groupIds } };
  if (req.query.subject) match.subject = oid(assertId(req.query.subject, 'subject'));
  if (req.query.type) match.type = req.query.type;
  const range = dateRange(req.query.from, req.query.to);
  if (range) match.createdAt = range;

  const [students, subjects] = await Promise.all([gradeStats(match, ['student']), gradeStats(match, ['subject'])]);
  const subs = await Subject.find({ _id: { $in: subjects.map((s) => s.subject) } }).select('name');
  const sName = new Map(subs.map((s) => [String(s._id), s.name]));
  return {
    students: (await attachStudents(students, 'student')).sort((a, b) => b.avgPercent - a.avgPercent),
    subjects: subjects.map((s) => ({ ...s, name: sName.get(String(s.subject)) }))
  };
}

/** Reyting: o'rtacha baho (asosiy) va davomat foizi bo'yicha */
async function ratingReport(req) {
  const { groupIds } = await scope(req);
  const gMatch = { group: { $in: groupIds } };
  if (req.query.subject) gMatch.subject = oid(assertId(req.query.subject, 'subject'));
  const range = dateRange(req.query.from, req.query.to);

  const [grades, att] = await Promise.all([
    gradeStats(range ? { ...gMatch, createdAt: range } : gMatch, ['student']),
    attendanceStats(range ? { group: { $in: groupIds }, markedAt: range } : { group: { $in: groupIds } }, 'student')
  ]);
  const attMap = new Map(att.map((a) => [String(a._id), a.percent]));
  const rows = (await attachStudents(grades, 'student'))
    .map((r) => ({ ...r, attendancePercent: attMap.get(String(r.studentId)) ?? null }))
    .sort((a, b) => b.avgPercent - a.avgPercent || (b.attendancePercent ?? 0) - (a.attendancePercent ?? 0));
  return rows.map((r, i) => ({ rank: i + 1, ...r }));
}

module.exports = { attendanceReport, gradesReport, ratingReport };
