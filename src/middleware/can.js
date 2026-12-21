const ApiError = require('../utils/ApiError');

/**
 * Ruxsat tekshiruvi. Bir nechta ruxsat berilsa, ulardan BIRI yetarli:
 *   can('grade.set')
 *   can('homework.create', 'homework.view')
 */
module.exports = function can(...permissions) {
  return function (req, res, next) {
    if (!req.user) throw ApiError.unauthorized();
    if (permissions.some((p) => req.can(p))) return next();
    throw ApiError.forbidden();
  };
};
