const { Schema, model } = require('mongoose');

// Uyga vazifa faqat matn ko'rinishida (fayl yuklash hozircha yo'q)
const homeworkSchema = new Schema(
  {
    group: { type: Schema.Types.ObjectId, ref: 'Group', required: true },
    lesson: { type: Schema.Types.ObjectId, ref: 'Lesson', default: null },
    title: { type: String, required: [true, 'Sarlavha kerak'], trim: true },
    description: { type: String, trim: true },
    dueDate: Date,
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' }
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

homeworkSchema.index({ group: 1, dueDate: -1 });

module.exports = model('Homework', homeworkSchema);
