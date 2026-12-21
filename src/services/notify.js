const { Notification, User } = require('../models');

/** Bir nechta foydalanuvchiga bildirishnoma yuboradi */
async function toUsers(userIds, { type, message, link }) {
  const ids = [...new Set(userIds.filter(Boolean).map(String))];
  if (!ids.length) return;
  await Notification.insertMany(ids.map((user) => ({ user, type, message, link })));
}

/** O'quvchi va uning ota-onalariga */
async function toStudentAndParents(studentId, payload) {
  const student = await User.findById(studentId).select('parents');
  if (!student) return;
  await toUsers([student._id, ...(student.parents || [])], payload);
}

module.exports = { toUsers, toStudentAndParents };
