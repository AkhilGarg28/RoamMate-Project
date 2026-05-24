const mongoose = require('mongoose');

const travelPassportSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  countriesVisited: [{
    country: { type: String, required: true },
    visitedAt: { type: Date, default: Date.now },
    tripId: { type: mongoose.Schema.Types.ObjectId, ref: 'Trip' }
  }],
  citiesVisited: [{
    city: { type: String, required: true },
    country: { type: String, required: true },
    visitedAt: { type: Date, default: Date.now },
    tripId: { type: mongoose.Schema.Types.ObjectId, ref: 'Trip' }
  }],
  totalTrips: {
    type: Number,
    default: 0
  },
  totalPoints: {
    type: Number,
    default: 0
  },
  level: {
    type: Number,
    default: 1
  },
  badges: [{
    name: { type: String },
    icon: { type: String },
    earnedAt: { type: Date, default: Date.now }
  }],
  stats: {
    tripsCreated: { type: Number, default: 0 },
    tripsJoined: { type: Number, default: 0 },
    reviewsGiven: { type: Number, default: 0 },
    experiencesHosted: { type: Number, default: 0 }
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Index for faster queries
travelPassportSchema.index({ totalPoints: -1 });

module.exports = mongoose.model('TravelPassport', travelPassportSchema);
