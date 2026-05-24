const mongoose = require('mongoose');

const itineraryItemSchema = new mongoose.Schema({
  day: {
    type: Number,
    required: true
  },
  time: {
    type: String,
    required: true
  },
  activity: {
    type: String,
    required: true,
    maxlength: 200
  },
  location: {
    type: String,
    maxlength: 100
  },
  cost: {
    type: Number,
    default: 0
  },
  notes: {
    type: String,
    maxlength: 300
  },
  addedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

const itinerarySchema = new mongoose.Schema({
  tripId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Trip',
    required: true,
    unique: true
  },
  items: [itineraryItemSchema],
  totalDays: {
    type: Number,
    required: true
  },
  lastUpdatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// End of schema

module.exports = mongoose.model('Itinerary', itinerarySchema);
