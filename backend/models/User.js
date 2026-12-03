const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String }, // Optional for guest / Google Auth accounts
  googleId: { type: String }, // For Google Auth users
  avatar: { type: String },
  role: {
    type: String,
    enum: ['Homeowner', 'Worker', 'admin', null],
    default: null // Null until non-admin users select a role
  },
  createdAt: { type: Date, default: Date.now }
});

userSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.password;
    return ret;
  }
});

userSchema.set('toObject', {
  transform: (_doc, ret) => {
    delete ret.password;
    return ret;
  }
});

module.exports = mongoose.model('User', userSchema);
