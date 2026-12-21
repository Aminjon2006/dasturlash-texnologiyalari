const { Schema, model } = require('mongoose');

const centerSchema = new Schema(
  {
    name: { type: String, required: [true, 'Markaz nomi kerak'], trim: true },
    address: { type: String, trim: true },
    phone: { type: String, trim: true },
    logo: { type: String, trim: true },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

module.exports = model('Center', centerSchema);
