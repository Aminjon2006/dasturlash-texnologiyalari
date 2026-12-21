const { Grade, Group, Lesson, Homework } = require('../models');
const ApiError = require('../utils/ApiError');
const { ok } = require('../utils/response');
const { assertId, dateRange, paginate, includesId, sameId } = require('../utils/query');
const access = require('../services/access');
const audit = require('../services/audit');
const notify = require('../services/notify');
const { gradeStats, oid } = require('../services/stats');

/**
 * Baho manbasini aniqlaydi va egalikni tekshiradi:
 *  - type=lesson   -> lesson kerak; group va subject darsdan olinadi
 *  - type=homework -> homework kerak; group vazifadan, subject vazifa darsidan yoki body dan
 *  - type=exam     -> group va subject kerak
 */
async function resolveContext(req, body) {
  const ctx = { type: body.type, lesson: null, homework: null };

  if (body.type === 'lesson') {
    const lesson = await access.loadLesson(req, body.lesson);
    const group = await Group.findById(lesson.group);
    if (!access.canGradeLesson(req, lesson, group)) throw ApiError.forbidden("Bu darsga baho qo'ya olmaysiz");
    if (lesson.status === 'cancelled') throw ApiError.badRequest('Bekor qilingan darsga baho qo\'yilmaydi');
    return { ...ctx, lesson: lesson._id, group, subject: lesson.subject };
  }

  if (body.type === 'homework') {
    assertId(body.homework, 'homework');
    const hw = await Homework.findById(body.homework);
    if (!hw) throw ApiError.notFound('Uyga vazifa topilmadi');
    const group = await access.loadGroup(req, hw.group);
    await access.assertTeachesGroup(req, group);
    let subject = body.subject;
    if (!subject && hw.lesson) subject = (await Lesson.findById(hw.lesson))?.subject;
    if (!subject) throw ApiError.badRequest('subject kerak');
    return { ...ctx, homework: hw._id, lesson: hw.lesson, group, subject };
  }

  if (body.type === 'exam') {
    const group = await access.loadGroup(req, body.group);
    await access.assertTeachesGroup(req, group);
    assertId(body.subject, 'subject');
    if (group.subjects.length && !includesId(group.subjects, body.subject))
      throw ApiError.badRequest("Bu fan guruh fanlari ro'yxatida yo'q");
    return { ...ctx, group, subject: body.subject };
  }

  throw ApiError.badRequest('type: lesson, homework yoki exam');
}

function buildGrade(req, ctx, item, body) {
  if (!includesId(ctx.group.students, item.student)) throw ApiError.badRequest(`O'quvchi guruhda emas: ${item.student}`);
  return {
    student: item.student,
    group: ctx.group._id,
    subject: ctx.subject,
    lesson: ctx.lesson,
    homework: ctx.homework,
    type: ctx.type,
    score: item.score,
    maxScore: item.maxScore ?? body.maxScore ?? 5,
    comment: item.comment,
    gradedBy: req.user._id
  };
}

const notifyGrade = (g) =>
  notify.toStudentAndParents(g.student, {
    type: 'grade',
    message: `Yangi baho: ${g.score}/${g.maxScore}`,
    link: `/grades/${g._id}`
  });

/** POST /api/grades { student, type, lesson|homework|group+subject, score, maxScore?, comment? } */
exports.create = async (req, res) => {
  const ctx = await resolveContext(req, req.body);
  const grade = await Grade.create(buildGrade(req, ctx, req.body, req.body));
  await notifyGrade(grade);
  ok(res, grade, 201);
};

/** POST /api/grades/bulk { type, lesson|homework|group+subject, maxScore?, grades: [{ student, score, comment? }] } */
exports.bulkCreate = async (req, res) => {
  const ctx = await resolveContext(req, req.body);
  const docs = req.body.grades.map((g) => buildGrade(req, ctx, g, req.body));
  const created = await Grade.insertMany(docs);
  await Promise.all(created.map(notifyGrade));
  ok(res, created, 201);
};

async function loadOwnGrade(req) {
  assertId(req.params.id);
  const grade = await Grade.findById(req.params.id);
  if (!grade) throw ApiError.notFound('Baho topilmadi');
  await access.loadGroup(req, grade.group); // markaz tekshiruvi
  if (!access.isCenterStaff(req) && !sameId(grade.gradedBy, req.user._id))
    throw ApiError.forbidden("Faqat o'zingiz qo'ygan bahoni o'zgartira olasiz");
  return grade;
}

/** PATCH /api/grades/:id { score?, maxScore?, comment? } - auditlogs ga yoziladi */
exports.update = async (req, res) => {
  const grade = await loadOwnGrade(req);
  const before = grade.toObject();
  for (const k of ['score', 'maxScore', 'comment']) if (req.body[k] !== undefined) grade[k] = req.body[k];
  await grade.save();
  await audit.log(req, { action: 'grade.edit', entity: 'Grade', entityId: grade._id, before, after: grade });
  if (before.score !== grade.score) await notifyGrade(grade);
  ok(res, grade);
};

/** DELETE /api/grades/:id */
exports.remove = async (req, res) => {
  const grade = await loadOwnGrade(req);
  await grade.deleteOne();
  await audit.log(req, { action: 'grade.delete', entity: 'Grade', entityId: grade._id, before: grade });
  ok(res, { message: "Baho o'chirildi" });
};

/** GET /api/grades?group=&student=&subject=&type=&lesson=&from=&to= */
exports.list = async (req, res) => {
  const filter = {};
  const ids = await access.visibleGroupIds(req);
  if (req.query.group) {
    const g = assertId(req.query.group, 'group');
    if (!includesId(ids, g)) throw ApiError.forbidden("Bu guruhga ruxsat yo'q");
    filter.group = g;
  } else if (!req.isSuper || req.centerId) {
    filter.group = { $in: ids };
  }
  if (req.query.student) filter.student = assertId(req.query.student, 'student');
  if (req.query.subject) filter.subject = assertId(req.query.subject, 'subject');
  if (req.query.lesson) filter.lesson = assertId(req.query.lesson, 'lesson');
  if (req.query.type) filter.type = req.query.type;
  const range = dateRange(req.query.from, req.query.to);
  if (range) filter.createdAt = range;

  const { page, limit, skip } = paginate({ limit: 50, ...req.query });
  const [items, total] = await Promise.all([
    Grade.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('student', 'firstName lastName')
      .populate('subject', 'name')
      .populate('gradedBy', 'firstName lastName'),
    Grade.countDocuments(filter)
  ]);
  ok(res, items, 200, { page, limit, total });
};

/** GET /api/grades/me?subject=&group= - o'z baholari va fanlar bo'yicha o'rtacha */
exports.me = async (req, res) => {
  const filter = { student: req.user._id };
  if (req.query.subject) filter.subject = oid(assertId(req.query.subject, 'subject'));
  if (req.query.group) filter.group = oid(assertId(req.query.group, 'group'));

  const [grades, bySubject, overall] = await Promise.all([
    Grade.find(filter).sort({ createdAt: -1 }).limit(200).populate('subject', 'name').populate('lesson', 'date topic'),
    gradeStats(filter, ['subject']),
    gradeStats(filter, ['student'])
  ]);
  await Grade.populate(bySubject, { path: 'subject', select: 'name', model: 'Subject' });
  ok(res, { overall: overall[0] || null, bySubject, grades });
};
