const mongoose = require('mongoose');

const aiTripCacheSchema = new mongoose.Schema({
  destination: { type: String, required: true },
  days: { type: Number, required: true },
  budget: { type: Number, required: true },
  currency: { type: String, required: true },
  groupType: { type: String, required: true },
  interests: [{ type: String }],
  tripPlan: { type: mongoose.Schema.Types.Mixed, required: true },
  createdAt: { type: Date, default: Date.now }
});

// TTL index on createdAt to auto-expire after 60 days (60 days * 24h * 60m * 60s)
aiTripCacheSchema.index({ createdAt: 1 }, { expireAfterSeconds: 5184000 });

// Unique compound index to prevent duplicate cache entries at the database level
aiTripCacheSchema.index(
  { destination: 1, days: 1, budget: 1, currency: 1, groupType: 1 },
  { unique: true }
);

module.exports = mongoose.model('AITripCache', aiTripCacheSchema);
