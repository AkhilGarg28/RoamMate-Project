const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  tripId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Trip',
  },
  conversationId: {
    type: String,
    required: true,
  },
  senderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  content: {
    type: String,
    required: function() {
      // Content is required if there is no media URL
      return !this.mediaUrl;
    }
  },
  mediaUrl: {
    type: String,
    default: null
  }
}, { timestamps: true });

module.exports = mongoose.model('Message', messageSchema);
