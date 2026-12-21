/** Kutilgan xatolar uchun: throw new ApiError(404, 'Guruh topilmadi') */
class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }

  static badRequest(msg = "Noto'g'ri so'rov", details) { return new ApiError(400, msg, details); }
  static unauthorized(msg = 'Tizimga kiring') { return new ApiError(401, msg); }
  static forbidden(msg = "Ruxsat yo'q") { return new ApiError(403, msg); }
  static notFound(msg = 'Topilmadi') { return new ApiError(404, msg); }
  static conflict(msg = 'Allaqachon mavjud') { return new ApiError(409, msg); }
}

module.exports = ApiError;
