const { Schema, model } = require('mongoose');

const gradeSchema = new Schema(
  {
    student: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    group: { type: Schema.Types.ObjectId, ref: 'Group', required: true },
    subject: { type: Schema.Types.ObjectId, ref: 'Subject', required: true },
    lesson: { type: Schema.Types.ObjectId, ref: 'Lesson', default: null },
    homework: { type: Schema.Types.ObjectId, ref: 'Homework', default: null },
    type: { type: String, enum: ['lesson', 'homework', 'exam'], required: true },
    score: { type: Number, required: [true, 'Baho kerak'], min: 0 },
    maxScore: { type: Number, default: 5, min: 1 },
    comment: { type: String, trim: true },
    gradedBy: { type: Schema.Types.ObjectId, ref: 'User' }
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

gradeSchema.index({ student: 1, subject: 1 });
gradeSchema.index({ student: 1, group: 1 });
gradeSchema.index({ group: 1, subject: 1 });

gradeSchema.pre('validate', function () {
  if (this.score > this.maxScore) this.invalidate('score', 'Baho maxScore dan oshmasin');
});

module.exports = model('Grade', gradeSchema);
