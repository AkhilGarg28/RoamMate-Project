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
    // Required only for local (email/password) accounts; Google-only
    // accounts have no password.
    required: function () { return !this.googleId; },
  },
  // Google account subject ID (`sub` claim) for "Sign in with Google".
  googleId: {
    type: String,
    unique: true,
    sparse: true, // allow many local users with no googleId
  },
  authProvider: {
    type: String,
    enum: ['local', 'google', 'both'],
    default: 'local',
  },
  name: { type: String },
  bio: { type: String },
  photoUrl: { type: String, default: 'https://ui-avatars.com/api/?name=User' },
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
  isVerified: { type: Boolean, default: false },
  tripsCreated: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Trip' }]
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
