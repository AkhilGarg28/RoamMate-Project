const mongoose = require('mongoose');

const verificationSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  idType: {
    type: String,
    enum: ['passport', 'drivers_license', 'national_id'],
    required: true
  },
  idNumber: {
    type: String,
    required: true
  },
  frontImageUrl: {
    type: String,
    required: true
  },
  backImageUrl: {
    type: String
  },
  selfieUrl: {
    type: String,
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending'
  },
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  reviewedAt: {
    type: Date
  },
  rejectionReason: {
    type: String
  },
  submittedAt: {
    type: Date,
    default: Date.now
  }
});

// Index for faster queries
verificationSchema.index({ status: 1 });

module.exports = mongoose.model('Verification', verificationSchema);
