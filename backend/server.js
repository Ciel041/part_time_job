require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const authRoutes = require('./routes/auth');
const jobRoutes = require('./routes/jobs');
const messageRoutes = require('./routes/messages');

const app = express();
app.use(cors());
app.use(express.json());

// Replace with your MongoDB connection string if you have one.
// For MVP local testing, we'll use a local db or just mock if mongodb is not running.
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/jobmarketplace';

mongoose.connect(MONGODB_URI)
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.log('MongoDB connection error. Please ensure MongoDB is running locally or provide a valid URI in .env.', err));

app.use('/api/auth', authRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/messages', messageRoutes);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
