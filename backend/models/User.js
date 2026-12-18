const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
  },
  password: {
    type: String,
    // Required for email/password accounts; Google-only accounts have none.
    required: function () { return !this.googleId; },
  },
  googleId: { type: String, unique: true, sparse: true },
  authProvider: { type: String, enum: ['local', 'google', 'both'], default: 'local' },
  name: { type: String },
  bio: { type: String },
  profilePhoto: { type: String, default: "" },
  gallery: [{ type: String }],
  preferences: {
    interests: [{ type: String }],
    budget: { type: String, enum: ['Low', 'Medium', 'High', ''], default: '' },
    availability: { type: String, default: '' },
    preferredDestinations: [{ type: String }],
    travelStyle: { type: String, default: '' }
  },
  followers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  following: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  tripsCompleted: { type: Number, default: 0 },
  isVerified: {
    type: Boolean,
    default: false
  },
  verification: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Verification' 
  },
  isPro: {
    type: Boolean,
    default: false
  },
  flagged: { type: Boolean, default: false },
  avgRating: { type: Number, default: 0 },
  reviewCount: { type: Number, default: 0 },
  averageRating: { type: Number, default: 0 },
  totalReviews: { type: Number, default: 0 },
  ratingBreakdown: {
    5: { type: Number, default: 0 },
    4: { type: Number, default: 0 },
    3: { type: Number, default: 0 },
    2: { type: Number, default: 0 },
    1: { type: Number, default: 0 }
  },
  interests: [{ type: String }],
  travelDNA: { type: String },
  country: { type: String },
  currency: { type: String, default: 'INR' },
  blockedUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  savedTrips: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Trip' }],
  tripsCreated: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Trip' }],
  aiUsage: {
    count: { type: Number, default: 0 },
    lastReset: { type: Date, default: Date.now }
  }
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
