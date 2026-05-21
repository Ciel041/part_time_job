const express = require('express');
const User = require('../models/User');
const router = express.Router();

// Mock Google Login / Basic Login for MVP
// In a real app, use passport-google-oauth20
// Register
router.post('/register', async (req, res) => {
  const { email, name, password } = req.body;
  try {
    let user = await User.findOne({ email });
    if (user) {
      return res.status(400).json({ error: 'User already exists' });
    }
    user = new User({ email, name, password });
    await user.save();
    res.json({ user });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    let user = await User.findOne({ email });
    if (!user) {
      // For anonymous guest logins, we still want to auto-create them if they use the special guest_ email format
      if (email.startsWith('guest_')) {
        user = new User({ email, name: 'Guest User' });
        await user.save();
        return res.json({ user });
      }
      return res.status(400).json({ error: 'Invalid credentials' });
    } 
    
    if (user.password && password && user.password !== password) {
      return res.status(401).json({ error: 'Incorrect password' });
    }
    
    res.json({ user });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Role Selection
router.post('/select-role', async (req, res) => {
  const { userId, role } = req.body;
  try {
    if (!['Homeowner', 'Worker'].includes(role)) {
      return res.status(400).json({ error: 'Invalid role' });
    }
    const user = await User.findByIdAndUpdate(userId, { role }, { new: true });
    res.json({ user });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
