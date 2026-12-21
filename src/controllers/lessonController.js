const { Lesson, Group, User, Attendance } = require('../models');
const ApiError = require('../utils/ApiError');
const { ok } = require('../utils/response');
const { pick, assertId, dateRange, sameId, includesId, paginate } = require('../utils/query');
const access = require('../services/access');
const audit = require('../services/audit');
const notify = require('../services/notify');

const DAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const STATUS_UZ = { present: 'keldi', absent: 'kelmadi', late: 'kechikdi', excused: 'sababli' };

/** Dars yaratish/tahrirlash uchun umumiy tekshiruv: fan guruhda bormi, o'qituvchi kim */
async function resolveLessonOwner(req, group, subjectId, teacherId) {
  assertId(subjectId, 'subject');
  if (group.subjects.length && !includesId(group.subjects, subjectId))
    throw ApiError.badRequest("Bu fan guruh fanlari ro'yxatida yo'q");

  if (access.isCenterStaff(req)) {
    const teacher = teacherId || group.teacher;
    if (!teacher) throw ApiError.badRequest("teacher kerak (guruhda mas'ul o'qituvchi yo'q)");
    assertId(teacher, 'teacher');
    const ok = await User.exists({ _id: teacher, center: group.center, roles: 'TEACHER', isActive: true });
    if (!ok) throw ApiError.badRequest('teacher: markazda faol o\'qituvchi topilmadi');
    return teacher;
  }

  // O'qituvchi faqat o'zi uchun va o'zi dars beradigan guruhga dars qo'sha oladi
  if (teacherId && !sameId(teacherId, req.user._id)) throw ApiError.forbidden("Boshqa o'qituvchi nomidan dars qo'sha olmaysiz");
  await access.assertTeachesGroup(req, group);
  return req.user._id;
}

/** GET /api/lessons?group=&subject=&teacher=&status=&from=&to=&page=&limit= */
exports.list = async (req, res) => {
  const filter = req.centerFilter();
  if (!access.canViewAll(req)) filter.group = { $in: await access.visibleGroupIds(req) };
  if (req.query.group) {
    const g = assertId(req.query.group, 'group');
    if (filter.group && !includesId(filter.group.$in, g)) throw ApiError.forbidden("Bu guruhga ruxsat yo'q");
    filter.group = g;
  }
  if (req.query.subject) filter.subject = assertId(req.query.subject, 'subject');
  if (req.query.teacher) filter.teacher = assertId(req.query.teacher, 'teacher');
  if (req.query.status) filter.status = req.query.status;
  const range = dateRange(req.query.from, req.query.to);
  if (range) filter.date = range;

  const { page, limit, skip } = paginate({ limit: 50, ...req.query });
  const [items, total] = await Promise.all([
    Lesson.find(filter)
      .sort({ date: -1, startTime: 1 })
      .skip(skip)
      .limit(limit)
      .populate('group', 'name')
      .populate('subject', 'name')
      .populate('teacher', 'firstName lastName'),
    Lesson.countDocuments(filter)
  ]);
  ok(res, items, 200, { page, limit, total });
};

exports.get = async (req, res) => {
  const lesson = await access.loadLesson(req, req.params.id);
  const group = await Group.findById(lesson.group);
  await access.assertCanSeeGroup(req, group);
  await lesson.populate([
    { path: 'group', select: 'name' },
    { path: 'subject', select: 'name' },
    { path: 'teacher', select: 'firstName lastName' }
  ]);
  ok(res, lesson);
};

/** POST /api/lessons { group, subject, teacher?, date, startTime?, endTime?, topic? } */
exports.create = async (req, res) => {
  const group = await access.loadGroup(req, req.body.group);
  const teacher = await resolveLessonOwner(req, group, req.body.subject, req.body.teacher);
  const lesson = await Lesson.create({
    ...pick(req.body, ['date', 'topic', 'status']),
    startTime: req.body.startTime || group.startTime,
    endTime: req.body.endTime || group.endTime,
    group: group._id,
    subject: req.body.subject,
    teacher,
    center: group.center,
    createdBy: req.user._id
  });
  ok(res, lesson, 201);
};

/**
 * POST /api/lessons/generate { group, subject, teacher?, from, to }
 * Guruhning dars kunlari (days) bo'yicha jadval tuzadi. Mavjud darslar takrorlanmaydi.
 */
exports.generate = async (req, res) => {
  const group = await access.loadGroup(req, req.body.group);
  if (!group.days.length) throw ApiError.badRequest('Guruhda dars kunlari (days) belgilanmagan');
  const teacher = await resolveLessonOwner(req, group, req.body.subject, req.body.teacher);

  const from = new Date(req.body.from);
  const to = new Date(req.body.to);
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || from > to)
    throw ApiError.badRequest("from va to sanalari noto'g'ri");
  if ((to - from) / 86400000 > 186) throw ApiError.badRequest('Bir martada ko\'pi bilan 6 oylik jadval tuziladi');

  const existing = await Lesson.find({ group: group._id, subject: req.body.subject, date: { $gte: from, $lte: to } }).select('date');
  const taken = new Set(existing.map((l) => l.date.toISOString().slice(0, 10)));

  const docs = [];
  for (let d = new Date(from); d <= to; d.setUTCDate(d.getUTCDate() + 1)) {
    const key = d.toISOString().slice(0, 10);
    if (group.days.includes(DAY_KEYS[d.getUTCDay()]) && !taken.has(key)) {
      docs.push({
        group: group._id,
        subject: req.body.subject,
        teacher,
        center: group.center,
        date: new Date(key),
        startTime: group.startTime,
        endTime: group.endTime,
        createdBy: req.user._id
      });
    }
  }
  const created = docs.length ? await Lesson.insertMany(docs) : [];
  ok(res, { created: created.length, lessons: created }, 201);
};

/** PATCH /api/lessons/:id { date, startTime, endTime, status, topic, teacher (faqat xodim) } */
exports.update = async (req, res) => {
  const lesson = await access.loadLesson(req, req.params.id);
  const group = await Group.findById(lesson.group);
  const staff = access.isCenterStaff(req);
  if (!staff && !sameId(lesson.teacher, req.user._id) && !sameId(group.teacher, req.user._id))
    throw ApiError.forbidden("Bu dars sizniki emas");

  const data = pick(req.body, ['date', 'startTime', 'endTime', 'status', 'topic']);
  if (req.body.teacher !== undefined) {
    if (!staff) throw ApiError.forbidden("O'qituvchini faqat admin almashtiradi");
    data.teacher = await resolveLessonOwner(req, group, lesson.subject, req.body.teacher);
  }
  const before = lesson.toObject();
  Object.assign(lesson, data);
  await lesson.save();
  if (data.status || data.date) await audit.log(req, { action: 'lesson.edit', entity: 'Lesson', entityId: lesson._id, before, after: lesson });
  ok(res, lesson);
};

/** GET /api/lessons/:id/attendance - guruh ro'yxati va har bir o'quvchi holati */
exports.getAttendance = async (req, res) => {
  const lesson = await access.loadLesson(req, req.params.id);
  const group = await Group.findById(lesson.group).populate('students', 'firstName lastName');
  await access.assertCanSeeGroup(req, group);

  const records = await Attendance.find({ lesson: lesson._id });
  const byStudent = new Map(records.map((r) => [String(r.student), r]));
  const staffView = access.canViewAll(req) || access.canMarkLesson(req, lesson, group);
  const roster = group.students
    .filter((s) => staffView || sameId(s._id, req.user._id) || includesId(req.user.children, s._id))
    .map((s) => {
      const r = byStudent.get(String(s._id));
      return { student: s, status: r?.status || null, note: r?.note || null, markedAt: r?.markedAt || null };
    });
  // Frontend tugmalarni shunga qarab ko'rsatadi
  ok(res, {
    lesson,
    roster,
    canMark: access.canMarkLesson(req, lesson, group),
    canGrade: access.canGradeLesson(req, lesson, group)
  });
};

/**
 * POST /api/lessons/:id/attendance
 * { records: [{ student, status: present|absent|late|excused, note? }] }
 */
exports.markAttendance = async (req, res) => {
  const lesson = await access.loadLesson(req, req.params.id);
  const group = await Group.findById(lesson.group);
  if (!access.canMarkLesson(req, lesson, group)) throw ApiError.forbidden("Bu darsga davomat qila olmaysiz");
  if (lesson.status === 'cancelled') throw ApiError.badRequest('Bekor qilingan darsga davomat qilinmaydi');

  const records = req.body.records;
  for (const r of records) {
    if (!includesId(group.students, r.student)) throw ApiError.badRequest(`O'quvchi guruhda emas: ${r.student}`);
  }

  const existing = await Attendance.find({ lesson: lesson._id, student: { $in: records.map((r) => r.student) } });
  const old = new Map(existing.map((a) => [String(a.student), a]));
  const dateStr = lesson.date.toISOString().slice(0, 10);
  const saved = [];

  for (const r of records) {
    const prev = old.get(String(r.student));
    const doc = await Attendance.findOneAndUpdate(
      { lesson: lesson._id, student: r.student },
      { group: group._id, status: r.status, note: r.note, markedBy: req.user._id, markedAt: new Date() },
      { upsert: true, returnDocument: 'after', runValidators: true, setDefaultsOnInsert: true }
    );
    saved.push(doc);

    if (prev && prev.status !== r.status) {
      await audit.log(req, { action: 'attendance.edit', entity: 'Attendance', entityId: doc._id, before: prev, after: doc });
    }
    if ((r.status === 'absent' || r.status === 'late') && (!prev || prev.status !== r.status)) {
      await notify.toStudentAndParents(r.student, {
        type: 'absence',
        message: `${dateStr} kungi darsda holat: ${STATUS_UZ[r.status]}`,
        link: `/lessons/${lesson._id}`
      });
    }
  }

  if (lesson.status === 'planned') {
    lesson.status = 'done';
    await lesson.save();
  }
  ok(res, saved);
};
