const { Schema, model } = require('mongoose');

const subjectSchema = new Schema(
  {
    center: { type: Schema.Types.ObjectId, ref: 'Center', required: true },
    name: { type: String, required: [true, 'Fan nomi kerak'], trim: true },
    description: { type: String, trim: true },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

// Bir markazda bir xil nomli fan takrorlanmaydi
subjectSchema.index({ center: 1, name: 1 }, { unique: true });

module.exports = model('Subject', subjectSchema);
