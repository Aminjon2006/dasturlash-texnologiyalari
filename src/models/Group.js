const { Schema, model } = require('mongoose');

const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

const groupSchema = new Schema(
  {
    center: { type: Schema.Types.ObjectId, ref: 'Center', required: true },
    name: { type: String, required: [true, 'Guruh nomi kerak'], trim: true },
    subjects: [{ type: Schema.Types.ObjectId, ref: 'Subject' }],
    teacher: { type: Schema.Types.ObjectId, ref: 'User' }, // mas'ul o'qituvchi
    leader: { type: Schema.Types.ObjectId, ref: 'User', default: null }, // sinf sardori
    students: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    days: [{ type: String, enum: DAYS }],
    startTime: { type: String, match: [TIME, 'Vaqt HH:MM formatida bo\'lsin'] },
    endTime: { type: String, match: [TIME, 'Vaqt HH:MM formatida bo\'lsin'] },
    room: { type: String, trim: true },
    startDate: Date,
    endDate: Date,
    monthlyFee: { type: Number, min: 0, default: 0 },
    status: { type: String, enum: ['active', 'finished', 'archived'], default: 'active' }
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

groupSchema.index({ center: 1 });
groupSchema.index({ students: 1 });
groupSchema.index({ teacher: 1 });

groupSchema.statics.DAYS = DAYS;

module.exports = model('Group', groupSchema);
