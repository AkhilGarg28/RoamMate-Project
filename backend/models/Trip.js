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
  location: {
    type: { type: String, default: 'Point', enum: ['Point'] },
    coordinates: { type: [Number], required: true } // [lng, lat]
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
  status: {
    type: String,
    enum: ['active', 'completed', 'cancelled'],
    default: 'active'
  },
  tags: [{ 
    type: String 
  }],
  pendingRequests: [{
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    message: String,
    requestedAt: { type: Date, default: Date.now },
  }],
  acceptedMembers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  itinerary: [{
    day: Number,
    title: String,
    activities: [String]
  }],
}, { timestamps: true });

tripSchema.index({ location: '2dsphere' });

module.exports = mongoose.model('Trip', tripSchema);
