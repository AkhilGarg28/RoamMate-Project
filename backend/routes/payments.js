const express = require('express');
const router = express.Router();
const authRouter = require('./auth');
const verifyToken = authRouter.verifyToken;
const User = require('../models/User');
const Subscription = require('../models/Subscription');
const { demoPaymentsEnabled, paymentsUnavailable } = require('../config/payments');

// POST create checkout session
router.post('/checkout-session', verifyToken, async (req, res) => {
  // No payment provider is connected yet: refuse to grant Pro unless demo
  // payments were explicitly enabled for non-production local development.
  if (!demoPaymentsEnabled()) {
    return paymentsUnavailable(res);
  }
  try {
    const userId = req.user.id || req.user._id;
    const user = await User.findById(userId);
    if (user) {
      user.isPro = true;
      await user.save();

      const endDate = new Date();
      endDate.setDate(endDate.getDate() + 30);
      await Subscription.findOneAndUpdate(
        { userId },
        {
          userId,
          plan: 'pro_monthly',
          status: 'active',
          startDate: new Date(),
          endDate,
          paymentMethod: 'stripe_demo',
          transactionId: `DEMO_${Date.now()}`,
          amount: user.country === 'US' ? 9.99 : 499,
          currency: user.country === 'US' ? 'USD' : 'INR',
          autoRenew: true,
          features: {
            unlimitedTrips: true,
            prioritySupport: true,
            advancedAnalytics: true,
            customBadge: true,
            adFree: true
          }
        },
        { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
      );
    }

    res.json({ url: '/subscription?upgraded=true', success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
