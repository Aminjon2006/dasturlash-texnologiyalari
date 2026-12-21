const { Schema, model } = require('mongoose');

const paymentSchema = new Schema({
  student: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  group: { type: Schema.Types.ObjectId, ref: 'Group', required: true },
  center: { type: Schema.Types.ObjectId, ref: 'Center', required: true },
  amount: { type: Number, required: [true, 'Summa kerak'], min: [1, "Summa musbat bo'lsin"] },
  month: { type: String, required: true, match: [/^\d{4}-(0[1-9]|1[0-2])$/, 'Oy "2026-12" formatida bo\'lsin'] },
  method: { type: String, enum: ['cash', 'card'], default: 'cash' },
  status: { type: String, enum: ['paid', 'partial'], default: 'paid' },
  receivedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  paidAt: { type: Date, default: Date.now }
});

paymentSchema.index({ student: 1, month: 1 });
paymentSchema.index({ center: 1, month: 1 });

module.exports = model('Payment', paymentSchema);
