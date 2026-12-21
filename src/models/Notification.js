const { Schema, model } = require('mongoose');

const notificationSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: ['absence', 'grade', 'announcement', 'payment'], required: true },
    message: { type: String, required: true },
    isRead: { type: Boolean, default: false },
    link: String
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

notificationSchema.index({ user: 1, isRead: 1 });

module.exports = model('Notification', notificationSchema);
