const { Notification } = require('../models');
const ApiError = require('../utils/ApiError');
const { ok } = require('../utils/response');
const { assertId, paginate } = require('../utils/query');

/** GET /api/notifications?unread=true */
exports.list = async (req, res) => {
  const filter = { user: req.user._id };
  if (req.query.unread === 'true') filter.isRead = false;
  const { page, limit, skip } = paginate(req.query);
  const [items, total, unread] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Notification.countDocuments(filter),
    Notification.countDocuments({ user: req.user._id, isRead: false })
  ]);
  ok(res, items, 200, { page, limit, total, unread });
};

/** PATCH /api/notifications/:id/read */
exports.markRead = async (req, res) => {
  assertId(req.params.id);
  const n = await Notification.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { isRead: true },
    { returnDocument: 'after' }
  );
  if (!n) throw ApiError.notFound('Bildirishnoma topilmadi');
  ok(res, n);
};

/** PATCH /api/notifications/read-all */
exports.markAllRead = async (req, res) => {
  const r = await Notification.updateMany({ user: req.user._id, isRead: false }, { isRead: true });
  ok(res, { updated: r.modifiedCount });
};
