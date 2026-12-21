const { AuditLog } = require('../models');

const plain = (doc) => (doc && typeof doc.toObject === 'function' ? doc.toObject() : doc);

/** auditlogs ga yozadi. Xato bo'lsa asosiy amalni to'xtatmaydi. */
async function log(req, { action, entity, entityId, before, after }) {
  try {
    await AuditLog.create({
      user: req.user?._id,
      center: req.user?.center || req.centerId || null,
      action,
      entity,
      entityId,
      before: plain(before),
      after: plain(after),
      ip: req.ip
    });
  } catch (err) {
    console.error('Audit log yozilmadi:', err.message);
  }
}

module.exports = { log };
