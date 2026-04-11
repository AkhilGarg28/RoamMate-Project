const express = require('express');
const router = express.Router();
const Message = require('../models/Message');
const User = require('../models/User');
const Trip = require('../models/Trip');
const authRouter = require('./auth');
const verifyToken = authRouter.verifyToken;

// GET User's Conversations
router.get('/conversations', verifyToken, async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Find all distinct conversation IDs where user sent or received messages
    // Wait, since we are building a chat app, we can group by conversationId.
    // However, if conversationId is e.g. "trip_123" OR "userA_userB".
    // A better way is to find all messages involving the user, then group by conversationId
    // For simplicity, let's just fetch all trips the user is part of, 
    // and format them as 'conversations'.
    
    const user = await User.findById(userId).populate('tripsCreated');
    const memberTrips = await Trip.find({
      $or: [
        { createdBy: userId },
        { acceptedMembers: userId }
      ]
    });

    const conversations = memberTrips.map(trip => ({
      conversationId: trip._id.toString(),
      name: trip.locationName || 'Trip Chat',
      photoUrl: trip.imageUrl || '',
      isGroup: true,
      membersCount: 1 + (trip.acceptedMembers?.length || 0), // Creator + Accepted Members
      lastMessage: "Tap to view chat...",
      timestamp: trip.updatedAt
    }));

    res.json(conversations);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET Messages by Conversation ID
router.get('/:conversationId', verifyToken, async (req, res) => {
  try {
    const messages = await Message.find({ conversationId: req.params.conversationId })
      .populate('senderId', 'name username profilePhoto')
      .sort('createdAt');
    res.json(messages);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST send message
router.post('/', verifyToken, async (req, res) => {
  try {
    const { conversationId, content, tripId } = req.body;
    const senderId = req.user.id;
    
    const newMessage = new Message({
      conversationId,
      content,
      senderId,
      tripId
    });
    
    await newMessage.save();
    
    // Socket emit is handled directly via server.js or we can rely on it if we attached io to req
    if (req.io) {
      req.io.to(conversationId).emit("receiveMessage", await newMessage.populate('senderId', 'name username profilePhoto'));
    }

    res.status(201).json(newMessage);
  } catch(err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
