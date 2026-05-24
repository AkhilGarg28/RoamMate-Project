const mongoose = require('mongoose');

const achievementSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  type: {
    type: String,
    enum: [
      'first_trip',
      'trip_creator',
      'social_butterfly',
      'verified_traveler',
      'quiz_master',
      'reviewer',
      'explorer',
      'pro_member',
      'experience_host',
      'globe_trotter'
    ],
    required: true
  },
  title: {
    type: String,
    required: true
  },
  description: {
    type: String,
    required: true
  },
  icon: {
    type: String,
    required: true
  },
  points: {
    type: Number,
    default: 10
  },
  unlockedAt: {
    type: Date,
    default: Date.now
  }
});

// Compound index to prevent duplicate achievements
achievementSchema.index({ userId: 1, type: 1 }, { unique: true });

module.exports = mongoose.model('Achievement', achievementSchema);
