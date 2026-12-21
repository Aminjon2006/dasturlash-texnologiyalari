const { validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');

/** express-validator qoidalaridan keyin qo'yiladi */
module.exports = function validate(req, res, next) {
  const errors = validationResult(req);
  if (errors.isEmpty()) return next();
  const details = errors.array().map((e) => ({ field: e.path, message: e.msg }));
  throw ApiError.badRequest(details[0].message, details);
};
