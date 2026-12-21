/**
 * Rol -> ruxsatlar xaritasi.
 *
 * Kod hech qachon rolni tekshirmaydi, faqat ruxsatni: can('grade.set').
 * Rollar oldindan belgilangan, ularni tahrirlash paneli yo'q.
 * Foydalanuvchida bir nechta rol bo'lishi mumkin (masalan ["STUDENT", "LEADER"]),
 * u holda ruxsatlar birlashtiriladi.
 */
const ROLES = {
  SUPER_ADMIN: ['*'],

  ADMIN: [
    'center.view',
    'user.create', 'user.manage', 'user.view',
    'subject.manage', 'subject.view',
    'group.create', 'group.assign_student', 'group.view',
    'lesson.manage', 'lesson.view',
    'attendance.view_all', 'grade.view_all',
    'homework.view',
    'announcement.send', 'announcement.view',
    'report.view', 'audit.view'
  ],

  MANAGER: [
    'user.view',
    'subject.view',
    'group.create', 'group.assign_student', 'group.view',
    'lesson.view',
    'payment.manage',
    'announcement.send', 'announcement.view',
    'report.view'
  ],

  RAHBAR: [
    'center.view', 'user.view', 'subject.view', 'group.view', 'lesson.view',
    'attendance.view_all', 'grade.view_all', 'homework.view',
    'announcement.view', 'payment.view_all',
    'report.view', 'audit.view'
  ],

  TEACHER: [
    'subject.view', 'group.view',
    'lesson.manage', 'lesson.view',
    'attendance.mark',
    'grade.set',
    'homework.create', 'homework.view',
    'announcement.send', 'announcement.view'
  ],

  LEADER: ['attendance.mark', 'announcement.send', 'grade.view_own'],

  STUDENT: [
    'group.view', 'lesson.view',
    'attendance.view_own', 'grade.view_own',
    'homework.view', 'announcement.view',
    'payment.view_own'
  ],

  PARENT: ['child.view', 'announcement.view']
};

const ROLE_NAMES = Object.keys(ROLES);

/** Foydalanuvchi rollaridan ruxsatlar to'plamini (Set) yig'adi. */
function permissionsOf(roles = []) {
  const set = new Set();
  for (const r of roles) (ROLES[r] || []).forEach((p) => set.add(p));
  return set;
}

/** Ruxsat bormi? '*' hamma narsaga ruxsat beradi. */
function hasPermission(roles, permission) {
  const perms = permissionsOf(roles);
  return perms.has('*') || perms.has(permission);
}

module.exports = { ROLES, ROLE_NAMES, permissionsOf, hasPermission };
