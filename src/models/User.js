const { Schema, model } = require('mongoose');
const bcrypt = require('bcryptjs');
const { ROLE_NAMES, permissionsOf } = require('../config/roles');

const userSchema = new Schema(
  {
    center: { type: Schema.Types.ObjectId, ref: 'Center', default: null }, // SUPER_ADMIN uchun null
    firstName: { type: String, required: [true, 'Ism kerak'], trim: true },
    lastName: { type: String, required: [true, 'Familiya kerak'], trim: true },
    phone: { type: String, trim: true },
    email: { type: String, trim: true, lowercase: true },
    passwordHash: { type: String, required: true, select: false },
    roles: {
      type: [{ type: String, enum: ROLE_NAMES }],
      validate: { validator: (v) => Array.isArray(v) && v.length > 0, message: 'Kamida bitta rol kerak' }
    },
    subjects: [{ type: Schema.Types.ObjectId, ref: 'Subject' }], // o'qituvchi fanlari
    parents: [{ type: Schema.Types.ObjectId, ref: 'User' }], // o'quvchining ota-onasi
    children: [{ type: Schema.Types.ObjectId, ref: 'User' }], // ota-onaning farzandlari
    isActive: { type: Boolean, default: true },
    lastLogin: Date
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

userSchema.index({ email: 1 }, { unique: true, sparse: true });
userSchema.index({ phone: 1 });
userSchema.index({ center: 1, roles: 1 });

userSchema.virtual('fullName').get(function () {
  return `${this.firstName} ${this.lastName}`;
});

userSchema.methods.setPassword = async function (password) {
  this.passwordHash = await bcrypt.hash(password, 10);
};

userSchema.methods.checkPassword = function (password) {
  return bcrypt.compare(password, this.passwordHash || '');
};

userSchema.methods.permissions = function () {
  return [...permissionsOf(this.roles)];
};

userSchema.set('toJSON', {
  virtuals: true,
  transform(doc, ret) {
    delete ret.passwordHash;
    delete ret.__v;
    delete ret.id;
    return ret;
  }
});

module.exports = model('User', userSchema);
