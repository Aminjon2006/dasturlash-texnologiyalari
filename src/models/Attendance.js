const { Schema, model } = require('mongoose');

const STATUSES = ['present', 'absent', 'late', 'excused'];

const attendanceSchema = new Schema({
  lesson: { type: Schema.Types.ObjectId, ref: 'Lesson', required: true },
  group: { type: Schema.Types.ObjectId, ref: 'Group', required: true },
  student: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  status: { type: String, enum: STATUSES, required: true },
  note: { type: String, trim: true },
  markedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  markedAt: { type: Date, default: Date.now }
});

// Bir darsda bitta o'quvchiga bitta davomat
attendanceSchema.index({ lesson: 1, student: 1 }, { unique: true });
attendanceSchema.index({ student: 1, markedAt: -1 });
attendanceSchema.index({ group: 1 });

attendanceSchema.statics.STATUSES = STATUSES;

module.exports = model('Attendance', attendanceSchema);
