const mongoose = require('mongoose');

const experienceSchema = new mongoose.Schema({
  hostId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  title: {
    type: String,
    required: true,
    maxlength: 100
  },
  description: {
    type: String,
    required: true,
    maxlength: 1000
  },
  category: {
    type: String,
    enum: ['adventure', 'cultural', 'food', 'nature', 'urban', 'wellness', 'other'],
    required: true
  },
  location: {
    name: { type: String, required: true },
    lat: { type: Number, required: true },
    lng: { type: Number, required: true }
  },
  price: {
    type: Number,
    required: true
  },
  currency: {
    type: String,
    default: 'INR'
  },
  duration: {
    type: Number, // in hours
    required: true
  },
  maxParticipants: {
    type: Number,
    required: true
  },
  images: [{ type: String }],
  includedItems: [{ type: String }],
  requirements: [{ type: String }],
  availableDates: [{
    date: { type: Date, required: true },
    slots: { type: Number, required: true },
    bookedSlots: { type: Number, default: 0 }
  }],
  rating: {
    type: Number,
    default: 0
  },
  reviewCount: {
    type: Number,
    default: 0
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'pending_approval'],
    default: 'pending_approval'
  },
  isProOnly: {
    type: Boolean,
    default: false
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Indexes
experienceSchema.index({ hostId: 1 });
experienceSchema.index({ category: 1, status: 1 });
experienceSchema.index({ 'location.lat': 1, 'location.lng': 1 });
experienceSchema.index({ status: 1, rating: -1 });

module.exports = mongoose.model('Experience', experienceSchema);
