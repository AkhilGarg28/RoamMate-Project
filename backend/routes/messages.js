const express = require('express');
const router = express.Router();
const Message = require('../models/Message');
const User = require('../models/User');
const Trip = require('../models/Trip');
const Conversation = require('../models/Conversation');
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

    const groupConversations = memberTrips.map(trip => ({
      conversationId: trip._id.toString(),
      name: trip.locationName || 'Trip Chat',
      photoUrl: trip.imageUrl || '',
      isGroup: true,
      status: trip.status,
      membersCount: 1 + (trip.acceptedMembers?.length || 0), // Creator + Accepted Members
      lastMessage: "Tap to view chat...",
      timestamp: trip.updatedAt
    }));

    // Find direct / pre-join conversations
    const directConvos = await Conversation.find({ participants: userId })
      .populate('participants', 'username profilePhoto')
      .populate('tripId', 'title locationName status');

    const formattedDirect = directConvos.map(c => {
      const otherUser = c.participants.find(p => p._id.toString() !== userId);
      return {
        conversationId: c._id.toString(),
        name: c.isPreJoin 
          ? `Request for: ${c.tripId ? (c.tripId.title || c.tripId.locationName) : 'Trip'}` 
          : otherUser?.username || 'Unknown',
        photoUrl: otherUser?.profilePhoto || '',
        isGroup: false,
        status: c.tripId ? c.tripId.status : 'active',
        isPreJoin: c.isPreJoin,
        lastMessage: c.lastMessage || "Tap to chat...",
        timestamp: c.lastMessageAt || c.updatedAt
      };
    });

    const allConversations = [...groupConversations, ...formattedDirect];
    // Sort by timestamp descending
    allConversations.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    res.json(allConversations);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const canAccessConversation = async (conversationId, userId) => {
  const uid = userId.toString();
  const convo = await Conversation.findById(conversationId).catch(() => null);
  if (convo) {
    return (convo.participants || []).some(p => p.toString() === uid);
  }
  const trip = await Trip.findById(conversationId).catch(() => null);
  if (trip) {
    return (
      trip.createdBy.toString() === uid ||
      (trip.acceptedMembers || []).some(m => m.toString() === uid)
    );
  }
  return false;
};

// GET Messages by Conversation ID
router.get('/:conversationId', verifyToken, async (req, res) => {
  try {
    const allowed = await canAccessConversation(req.params.conversationId, req.user.id);
    if (!allowed) {
      return res.status(403).json({ error: 'Access denied to this conversation' });
    }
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
    const { conversationId, content, tripId, mediaUrl } = req.body;
    const senderId = req.user.id;
    
    // We allow empty content if mediaUrl is provided
    if (!content && !mediaUrl) {
      return res.status(400).json({ error: 'Content or media is required' });
    }

    const allowed = await canAccessConversation(conversationId, senderId);
    if (!allowed) {
      return res.status(403).json({ error: 'Access denied to this conversation' });
    }

    const newMessage = new Message({
      conversationId,
      content: content || '',
      senderId,
      tripId: tripId || null,
      mediaUrl: mediaUrl || null
    });
    
    await newMessage.save();

    // If it's a direct conversation, update the last message
    await Conversation.findByIdAndUpdate(conversationId, {
       lastMessage: content,
       lastMessageAt: Date.now()
    }).catch(err => console.log('Not a direct convo, skip update'));
    
    // Socket emit is handled directly via server.js or we can rely on it if we attached io to req
    if (req.io) {
      req.io.to(conversationId).emit("receiveMessage", await newMessage.populate('senderId', 'name username profilePhoto'));
    }

    res.status(201).json(newMessage);
  } catch(err) {
    res.status(500).json({ error: err.message });
  }
});

// POST Pre-join chat
router.post('/prejoin', verifyToken, async (req, res) => {
  try {
    const { tripId } = req.body;
    const requesterId = req.user.id;
    
    const trip = await Trip.findById(tripId);
    if (!trip) return res.status(404).json({ error: 'Trip not found' });
    
    const hostId = trip.createdBy.toString();
    if (hostId === requesterId) {
      return res.status(400).json({ error: 'You cannot message yourself' });
    }

    // Check if a conversation already exists
    let convo = await Conversation.findOne({
      isPreJoin: true,
      tripId,
      participants: { $all: [requesterId, hostId] }
    });

    if (!convo) {
      convo = new Conversation({
        participants: [requesterId, hostId],
        tripId,
        isGroup: false,
        isPreJoin: true,
      });
      await convo.save();
    }

    res.json(convo);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
