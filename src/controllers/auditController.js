const { AuditLog } = require('../models');
const { ok } = require('../utils/response');
const { assertId, dateRange, paginate } = require('../utils/query');

/** GET /api/audit-logs?action=grade.edit&entity=Grade&entityId=&user=&from=&to= */
exports.list = async (req, res) => {
  const filter = req.centerFilter();
  if (req.query.action) filter.action = req.query.action;
  if (req.query.entity) filter.entity = req.query.entity;
  if (req.query.entityId) filter.entityId = assertId(req.query.entityId, 'entityId');
  if (req.query.user) filter.user = assertId(req.query.user, 'user');
  const range = dateRange(req.query.from, req.query.to);
  if (range) filter.createdAt = range;

  const { page, limit, skip } = paginate(req.query);
  const [items, total] = await Promise.all([
    AuditLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).populate('user', 'firstName lastName'),
    AuditLog.countDocuments(filter)
  ]);
  ok(res, items, 200, { page, limit, total });
};
