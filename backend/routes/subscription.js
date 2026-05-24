const express = require('express');
const router = express.Router();
const subscriptionController = require('../controllers/subscriptionController');
const authMiddleware = require('../middleware/authMiddleware');

// Get subscription plans
router.get('/plans', authMiddleware, subscriptionController.getPlans);

// Get user's subscription
router.get('/my-subscription', authMiddleware, subscriptionController.getSubscription);

// Subscribe to Pro
router.post('/subscribe', authMiddleware, subscriptionController.subscribe);

// Cancel subscription
router.post('/cancel', authMiddleware, subscriptionController.cancelSubscription);

// Reactivate subscription
router.post('/reactivate', authMiddleware, subscriptionController.reactivateSubscription);

module.exports = router;
