/**
 * Egalik (ownership) tekshiruvlari.
 * Ruxsat middleware'i (can) "bu ishni qila oladimi?" deb so'raydi,
 * bu yerdagi funksiyalar esa "AYNAN shu yozuv bilan ishlay oladimi?" deb so'raydi.
 */
const { Group, Lesson, User } = require('../models');
const ApiError = require('../utils/ApiError');
const { sameId, includesId, assertId } = require('../utils/query');

/** Markaz xodimi (Admin/Manager): markazidagi hamma guruhlarni boshqaradi */
const isCenterStaff = (req) => req.isSuper || req.can('user.manage') || req.can('group.create');

/** Markazdagi hamma ma'lumotni ko'ra oladi (xodimlar va rahbar) */
const canViewAll = (req) =>
  isCenterStaff(req) || req.can('report.view') || req.can('attendance.view_all') || req.can('grade.view_all');

/** Hujjat foydalanuvchi markaziga tegishli ekanini tekshiradi (aks holda 404) */
function assertSameCenter(req, doc, notFoundMsg = 'Topilmadi') {
  if (!doc) throw ApiError.notFound(notFoundMsg);
  if (!req.isSuper && !sameId(doc.center, req.user.center)) throw ApiError.notFound(notFoundMsg);
  return doc;
}

async function loadGroup(req, id) {
  assertId(id, 'group');
  const group = await Group.findById(id);
  return assertSameCenter(req, group, 'Guruh topilmadi');
}

async function loadLesson(req, id) {
  assertId(id, 'lesson');
  const lesson = await Lesson.findById(id);
  return assertSameCenter(req, lesson, 'Dars topilmadi');
}

/** O'qituvchi shu guruhda dars beradimi (mas'ul yoki kamida bitta darsi bor) */
async function teachesGroup(req, group) {
  if (sameId(group.teacher, req.user._id)) return true;
  return !!(await Lesson.exists({ group: group._id, teacher: req.user._id }));
}

/** Guruh ma'lumotini ko'rish huquqi */
async function canSeeGroup(req, group) {
  if (canViewAll(req)) return true;
  const me = req.user._id;
  if (includesId(group.students, me) || sameId(group.leader, me)) return true;
  if (req.can('child.view') && group.students.some((s) => includesId(req.user.children, s))) return true;
  return teachesGroup(req, group);
}

async function assertCanSeeGroup(req, group) {
  if (!(await canSeeGroup(req, group))) throw ApiError.forbidden("Bu guruhga ruxsat yo'q");
}

/** Guruhda "o'qituvchilik" qila oladimi: baho, vazifa, dars (xodim yoki o'qituvchi) */
async function assertTeachesGroup(req, group) {
  if (isCenterStaff(req)) return;
  if (!(await teachesGroup(req, group))) throw ApiError.forbidden("Siz bu guruhda dars bermaysiz");
}

/** Darsga davomat qila oladimi: dars o'qituvchisi, guruh o'qituvchisi, sinf sardori yoki xodim */
function canMarkLesson(req, lesson, group) {
  if (isCenterStaff(req)) return true;
  const me = req.user._id;
  return sameId(lesson.teacher, me) || sameId(group.teacher, me) || sameId(group.leader, me);
}

/** Darsga baho qo'ya oladimi: dars yoki guruh o'qituvchisi yoki xodim (sardor emas) */
function canGradeLesson(req, lesson, group) {
  if (isCenterStaff(req)) return true;
  const me = req.user._id;
  return sameId(lesson.teacher, me) || sameId(group.teacher, me);
}

/** Foydalanuvchi ko'ra oladigan guruhlar uchun Mongo filtri */
async function groupFilter(req) {
  const base = req.centerFilter();
  if (canViewAll(req)) return base;
  const me = req.user._id;
  const or = [{ teacher: me }, { students: me }, { leader: me }];
  if (req.can('lesson.manage')) {
    const ids = await Lesson.distinct('group', { teacher: me });
    if (ids.length) or.push({ _id: { $in: ids } });
  }
  if (req.can('child.view') && req.user.children?.length) or.push({ students: { $in: req.user.children } });
  return { ...base, $or: or };
}

/** Ko'ra oladigan guruhlar id ro'yxati */
async function visibleGroupIds(req) {
  return Group.distinct('_id', await groupFilter(req));
}

/** Ota-ona shu o'quvchining ota-onasimi */
function assertParentOf(req, studentId) {
  if (req.isSuper) return;
  if (!includesId(req.user.children, studentId)) throw ApiError.forbidden('Bu sizning farzandingiz emas');
}

/** Markazdagi foydalanuvchini yuklaydi */
async function loadUser(req, id, msg = 'Foydalanuvchi topilmadi') {
  assertId(id, 'user');
  const user = await User.findById(id);
  return assertSameCenter(req, user, msg);
}

module.exports = {
  isCenterStaff,
  canViewAll,
  assertSameCenter,
  loadGroup,
  loadLesson,
  loadUser,
  teachesGroup,
  canSeeGroup,
  assertCanSeeGroup,
  assertTeachesGroup,
  canMarkLesson,
  canGradeLesson,
  groupFilter,
  visibleGroupIds,
  assertParentOf
};
