const { Schema, model } = require('mongoose');

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

const lessonSchema = new Schema(
  {
    group: { type: Schema.Types.ObjectId, ref: 'Group', required: true },
    subject: { type: Schema.Types.ObjectId, ref: 'Subject', required: true },
    teacher: { type: Schema.Types.ObjectId, ref: 'User', required: true }, // darsni o'tgan o'qituvchi
    center: { type: Schema.Types.ObjectId, ref: 'Center', required: true },
    date: { type: Date, required: [true, 'Dars sanasi kerak'] },
    startTime: { type: String, match: TIME },
    endTime: { type: String, match: TIME },
    status: { type: String, enum: ['planned', 'done', 'cancelled'], default: 'planned' },
    topic: { type: String, trim: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' }
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

lessonSchema.index({ group: 1, subject: 1, date: 1 });
lessonSchema.index({ teacher: 1, date: 1 });

module.exports = model('Lesson', lessonSchema);
