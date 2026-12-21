const { Schema, model } = require('mongoose');

const auditLogSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User' },
    center: { type: Schema.Types.ObjectId, ref: 'Center', default: null }, // markaz bo'yicha filtr uchun
    action: { type: String, required: true }, // masalan "grade.edit"
    entity: { type: String, required: true }, // masalan "Grade"
    entityId: Schema.Types.ObjectId,
    before: Schema.Types.Mixed,
    after: Schema.Types.Mixed,
    ip: String
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

auditLogSchema.index({ center: 1, createdAt: -1 });
auditLogSchema.index({ entity: 1, entityId: 1 });

module.exports = model('AuditLog', auditLogSchema);
