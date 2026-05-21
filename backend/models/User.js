const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String }, // Optional since we support Google Auth
  googleId: { type: String }, // For Google Auth users
  avatar: { type: String },
  role: { type: String, enum: ['Homeowner', 'Worker', null], default: null }, // Null until they select
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('User', userSchema);
