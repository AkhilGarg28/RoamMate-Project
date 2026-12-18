const mongoose = require('mongoose');

const tripSchema = new mongoose.Schema({
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  title: {
    type: String,
    required: true
  },
  locationName: {
    type: String,
    required: true,
  },
  coordinates: {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
  },
  date: {
    type: Date,
    required: true,
  },
  membersCount: {
    type: Number,
    required: true,
    default: 1
  },
  description: {
    type: String,
  },
  budget: {
    type: Number,
    required: true,
    default: 0
  },
  imageUrl: {
    type: String,
  },
  // Expired trips are archived (not deleted) so hosts keep their history.
  status: {
    type: String,
    enum: ['active', 'archived'],
    default: 'active',
  },
  pendingRequests: [{
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    message: String,
    requestedAt: { type: Date, default: Date.now },
  }],
  acceptedMembers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }]
}, { timestamps: true });

module.exports = mongoose.model('Trip', tripSchema);
