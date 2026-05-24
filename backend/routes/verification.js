const express = require('express');
const router = express.Router();
const verificationController = require('../controllers/verificationController');
const authMiddleware = require('../middleware/authMiddleware');

// Submit verification
router.post('/submit', authMiddleware, verificationController.submitVerification);

// Get user's verification status
router.get('/status', authMiddleware, verificationController.getVerificationStatus);

// Get all pending verifications (admin only)
router.get('/pending', authMiddleware, verificationController.getPendingVerifications);

// Approve verification (admin only)
router.post('/:verificationId/approve', authMiddleware, verificationController.approveVerification);

// Reject verification (admin only)
router.post('/:verificationId/reject', authMiddleware, verificationController.rejectVerification);

module.exports = router;
