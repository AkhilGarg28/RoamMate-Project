const mongoose = require('mongoose');

const conversationSchema = new mongoose.Schema({
  participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  tripId: { type: mongoose.Schema.Types.ObjectId, ref: 'Trip' },
  isGroup: { type: Boolean, default: false },
  isPreJoin: { type: Boolean, default: false }, // For pre-join chat flow
  lastMessage: { type: String, default: '' },
  lastMessageAt: { type: Date, default: Date.now }
}, { timestamps: true });

module.exports = mongoose.model('Conversation', conversationSchema);
