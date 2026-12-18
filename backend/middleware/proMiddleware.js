const Subscription = require('../models/Subscription');
const User = require('../models/User');

// Check if user has active Pro subscription
const checkProStatus = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;

    const subscription = await Subscription.findOne({ userId });

    if (!subscription || subscription.status !== 'active') {
      const user = await User.findById(userId).select('isPro');
      if (user?.isPro) {
        req.subscription = { userId, plan: 'pro_monthly', status: 'active' };
        return next();
      }
      return res.status(403).json({
        success: false,
        error: 'This feature requires RoamMate Pro subscription',
        upgradeRequired: true
      });
    }

    // Check if subscription has expired
    if (subscription.endDate && new Date(subscription.endDate) < new Date()) {
      subscription.status = 'expired';
      await subscription.save();

      return res.status(403).json({ 
        success: false, 
        error: 'Your Pro subscription has expired',
        upgradeRequired: true
      });
    }

    // Attach subscription to request
    req.subscription = subscription;
    next();
  } catch (error) {
    console.error('Pro Status Check Error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to verify subscription status' 
    });
  }
};

module.exports = checkProStatus;
