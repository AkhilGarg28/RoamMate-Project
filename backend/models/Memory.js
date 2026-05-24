const mongoose = require('mongoose');

const memorySchema = new mongoose.Schema({
  tripId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Trip',
    required: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  type: {
    type: String,
    enum: ['photo', 'video', 'note'],
    required: true
  },
  mediaUrl: {
    type: String
  },
  caption: {
    type: String,
    maxlength: 500
  },
  location: {
    name: { type: String },
    lat: { type: Number },
    lng: { type: Number }
  },
  likes: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  comments: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    text: {
      type: String,
      required: true,
      maxlength: 300
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Indexes
memorySchema.index({ tripId: 1, createdAt: -1 });
memorySchema.index({ userId: 1 });

module.exports = mongoose.model('Memory', memorySchema);
