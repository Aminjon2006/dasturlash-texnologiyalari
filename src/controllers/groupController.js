const { Group, User, Subject } = require('../models');
const ApiError = require('../utils/ApiError');
const { ok } = require('../utils/response');
const { pick, assertId, sameId, includesId } = require('../utils/query');
const access = require('../services/access');
const audit = require('../services/audit');

const FIELDS = ['name', 'subjects', 'teacher', 'leader', 'students', 'days', 'startTime', 'endTime', 'room',
  'startDate', 'endDate', 'monthlyFee', 'status'];

async function assertUsers(ids, centerId, role, label) {
  const list = (Array.isArray(ids) ? ids : [ids]).filter(Boolean);
  if (!list.length) return;
  list.forEach((id) => assertId(id, label));
  const count = await User.countDocuments({ _id: { $in: list }, center: centerId, roles: role, isActive: true });
  if (count !== new Set(list.map(String)).size) throw ApiError.badRequest(`${label}: markazda faol ${role} topilmadi`);
}

async function validateGroup(data, centerId) {
  if (data.subjects?.length) {
    data.subjects.forEach((id) => assertId(id, 'subjects'));
    const n = await Subject.countDocuments({ _id: { $in: data.subjects }, center: centerId });
    if (n !== new Set(data.subjects.map(String)).size) throw ApiError.badRequest('subjects: markazda topilmadi');
  }
  if (data.teacher) await assertUsers(data.teacher, centerId, 'TEACHER', 'teacher');
  if (data.students) await assertUsers(data.students, centerId, 'STUDENT', 'students');
}

/**
 * Sinf sardori: LEADER roli guruhga sardor qilib tayinlanganda avtomatik qo'shiladi
 * va boshqa hech bir guruhda sardor bo'lmay qolsa olib tashlanadi.
 */
async function syncLeaderRole(newLeader, oldLeader) {
  if (newLeader) await User.updateOne({ _id: newLeader }, { $addToSet: { roles: 'LEADER' } });
  if (oldLeader && !sameId(oldLeader, newLeader)) {
    const stillLeader = await Group.exists({ leader: oldLeader });
    if (!stillLeader) await User.updateOne({ _id: oldLeader }, { $pull: { roles: 'LEADER' } });
  }
}

/** GET /api/groups?status=active&teacher=...&subject=... */
exports.list = async (req, res) => {
  const filter = await access.groupFilter(req);
  if (req.query.status) filter.status = req.query.status;
  if (req.query.teacher) filter.teacher = assertId(req.query.teacher, 'teacher');
  if (req.query.subject) filter.subjects = assertId(req.query.subject, 'subject');

  const groups = await Group.find(filter)
    .sort({ createdAt: -1 })
    .populate('teacher', 'firstName lastName')
    .populate('leader', 'firstName lastName')
    .populate('subjects', 'name')
    .lean();
  ok(res, groups.map(({ students, ...g }) => ({ ...g, studentCount: students.length })));
};

exports.get = async (req, res) => {
  const group = await access.loadGroup(req, req.params.id);
  await access.assertCanSeeGroup(req, group);
  await group.populate([
    { path: 'teacher', select: 'firstName lastName phone' },
    { path: 'leader', select: 'firstName lastName' },
    { path: 'subjects', select: 'name' },
    { path: 'students', select: 'firstName lastName phone isActive' }
  ]);
  ok(res, group);
};

exports.create = async (req, res) => {
  const data = pick(req.body, FIELDS);
  data.center = req.requireCenter();
  await validateGroup(data, data.center);
  if (data.leader && !includesId(data.students, data.leader))
    throw ApiError.badRequest("Sardor guruh o'quvchilaridan bo'lishi kerak");

  const group = await Group.create(data);
  await syncLeaderRole(group.leader, null);
  ok(res, group, 201);
};

exports.update = async (req, res) => {
  const group = await access.loadGroup(req, req.params.id);
  const data = pick(req.body, FIELDS);
  await validateGroup(data, group.center);

  const oldLeader = group.leader;
  Object.assign(group, data);
  if (group.leader && !includesId(group.students, group.leader))
    throw ApiError.badRequest("Sardor guruh o'quvchilaridan bo'lishi kerak");
  await group.save();
  if (data.leader !== undefined) await syncLeaderRole(group.leader, oldLeader);
  ok(res, group);
};

/** POST /api/groups/:id/students { students: [id, ...] } */
exports.addStudents = async (req, res) => {
  const group = await access.loadGroup(req, req.params.id);
  const ids = Array.isArray(req.body.students) ? req.body.students : [req.body.student].filter(Boolean);
  if (!ids.length) throw ApiError.badRequest("students ro'yxati kerak");
  await assertUsers(ids, group.center, 'STUDENT', 'students');

  await Group.updateOne({ _id: group._id }, { $addToSet: { students: { $each: ids } } });
  await audit.log(req, { action: 'group.add_students', entity: 'Group', entityId: group._id, after: { students: ids } });
  ok(res, await Group.findById(group._id).populate('students', 'firstName lastName'));
};

/** DELETE /api/groups/:id/students/:studentId */
exports.removeStudent = async (req, res) => {
  const group = await access.loadGroup(req, req.params.id);
  const studentId = assertId(req.params.studentId, 'student');
  if (!includesId(group.students, studentId)) throw ApiError.notFound("O'quvchi bu guruhda emas");

  group.students = group.students.filter((s) => !sameId(s, studentId));
  const wasLeader = sameId(group.leader, studentId);
  if (wasLeader) group.leader = null;
  await group.save();
  if (wasLeader) await syncLeaderRole(null, studentId);

  await audit.log(req, { action: 'group.remove_student', entity: 'Group', entityId: group._id, before: { student: studentId } });
  ok(res, group);
};
