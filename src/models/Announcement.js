const { Schema, model } = require('mongoose');

const announcementSchema = new Schema(
  {
    center: { type: Schema.Types.ObjectId, ref: 'Center', required: true },
    group: { type: Schema.Types.ObjectId, ref: 'Group', default: null }, // null = butun markaz
    title: { type: String, required: [true, 'Sarlavha kerak'], trim: true },
    body: { type: String, required: [true, 'Matn kerak'], trim: true },
    author: { type: Schema.Types.ObjectId, ref: 'User' }
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

announcementSchema.index({ center: 1, group: 1, createdAt: -1 });

module.exports = model('Announcement', announcementSchema);
