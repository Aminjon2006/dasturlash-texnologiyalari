const ApiError = require('../utils/ApiError');

function notFound(req, res, next) {
  next(ApiError.notFound(`Manzil topilmadi: ${req.method} ${req.originalUrl}`));
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let status = err.status || 500;
  let message = err.message || 'Server xatosi';
  let details = err.details;

  if (err.name === 'ValidationError') {
    status = 400;
    details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    message = details[0]?.message || "Ma'lumot noto'g'ri";
  } else if (err.name === 'CastError') {
    status = 400;
    message = `${err.path} noto'g'ri`;
  } else if (err.code === 11000) {
    status = 409;
    message = `Bu qiymat allaqachon mavjud: ${Object.keys(err.keyValue || {}).join(', ')}`;
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = "JSON formati noto'g'ri";
  }

  if (status >= 500) {
    console.error(err);
    if (process.env.NODE_ENV === 'production') message = 'Server xatosi';
  }

  const body = { success: false, message };
  if (details) body.details = details;
  res.status(status).json(body);
}

module.exports = { notFound, errorHandler, ApiError };
