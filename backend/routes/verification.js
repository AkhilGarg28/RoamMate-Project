const express = require('express');
const router = express.Router();
const verificationController = require('../controllers/verificationController');
const authMiddleware = require('../middleware/authMiddleware');
const User = require('../models/User');

// Admin verification guard
const requireAdmin = async (req, res, next) => {
  try {
    const userId = req.user?.id || req.user?._id;
    const user = await User.findById(userId).select('email isAdmin role');
    const adminEmails = (process.env.ADMIN_EMAILS || '')
      .split(',')
      .map(e => e.trim().toLowerCase())
      .filter(Boolean);
    const isAdmin =
      Boolean(user?.isAdmin) ||
      user?.role === 'admin' ||
      (user?.email && adminEmails.includes(user.email.toLowerCase()));
    if (!isAdmin) {
      return res.status(403).json({ success: false, error: 'Admin privileges required' });
    }
    next();
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to verify admin permissions' });
  }
};

// Submit verification
router.post('/submit', authMiddleware, verificationController.submitVerification);

// Get user's verification status
router.get('/status', authMiddleware, verificationController.getVerificationStatus);

// Get all pending verifications (admin only)
router.get('/pending', authMiddleware, requireAdmin, verificationController.getPendingVerifications);

// Approve verification (admin only)
router.post('/:verificationId/approve', authMiddleware, requireAdmin, verificationController.approveVerification);

// Reject verification (admin only)
router.post('/:verificationId/reject', authMiddleware, requireAdmin, verificationController.rejectVerification);

module.exports = router;
