const express = require('express');
const Message = require('../models/Message');
const router = express.Router();

// Get messages between two users for a specific job
router.get('/:jobId/:user1/:user2', async (req, res) => {
  try {
    const { jobId, user1, user2 } = req.params;
    
    const messages = await Message.find({
      jobId,
      $or: [
        { senderId: user1, receiverId: user2 },
        { senderId: user2, receiverId: user1 }
      ]
    }).sort({ createdAt: 1 });
    
    res.json(messages);
  } catch (err) {
    console.error('Error fetching messages:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Send a message
router.post('/', async (req, res) => {
  try {
    const { jobId, senderId, receiverId, text } = req.body;
    
    const newMessage = new Message({
      jobId,
      senderId,
      receiverId,
      text
    });
    
    await newMessage.save();
    res.status(201).json(newMessage);
  } catch (err) {
    console.error('Error sending message:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
