const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema({
  homeowner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  homeownerEmail: { type: String }, // Fallback for fetching jobs if ID is lost
  title: { type: String, required: true },
  description: { type: String, required: true },
  price: { type: Number, required: true },
  category: { type: String, required: true },
  contact: { type: String },
  location: { type: String },
  images: [{ type: String }],
  requirements: [{ type: String }],
  status: { type: String, enum: ['Open', 'Closed', 'Completed'], default: 'Open' },
  applicants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Job', jobSchema);
