const Subscription = require('../models/Subscription');
const User = require('../models/User');
const { demoPaymentsEnabled, paymentsUnavailable } = require('../config/payments');

// Get subscription plans
exports.getPlans = async (req, res) => {
  try {
    const user = req.user ? await User.findById(req.user.id || req.user._id).select('country') : null;
    const currency = user?.country === 'US' ? 'USD' : 'INR';

    const plans = {
      free: {
        name: 'Free',
        price: 0,
        currency,
        features: [
          'Create up to 3 trips per month',
          'Basic matching',
          'Standard support',
          'Community features'
        ]
      },
      pro_monthly: {
        name: 'Pro Monthly',
        price: currency === 'INR' ? 499 : 9.99,
        currency,
        interval: 'month',
        features: [
          'Unlimited trips',
          'Advanced AI matching',
          'Priority support',
          'Advanced analytics',
          'Custom Pro badge',
          'Ad-free experience',
          'Early access to new features'
        ]
      },
      pro_yearly: {
        name: 'Pro Yearly',
        price: currency === 'INR' ? 4999 : 99.99,
        currency,
        interval: 'year',
        savings: currency === 'INR' ? '₹989' : '$19.89',
        features: [
          'All Pro Monthly features',
          'Save 17% compared to monthly',
          'Exclusive yearly perks'
        ]
      }
    };

    res.json({ success: true, data: plans });
  } catch (error) {
    console.error('Get Plans Error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch plans' 
    });
  }
};

// Get user's subscription
exports.getSubscription = async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;

    let subscription = await Subscription.findOne({ userId }).lean();

    if (!subscription) {
      // Return default free plan
      subscription = {
        userId,
        plan: 'free',
        status: 'active',
        features: {
          unlimitedTrips: false,
          prioritySupport: false,
          advancedAnalytics: false,
          customBadge: false,
          adFree: false
        }
      };
    }

    res.json({ success: true, data: subscription });
  } catch (error) {
    console.error('Get Subscription Error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch subscription' 
    });
  }
};

// Subscribe to Pro
exports.subscribe = async (req, res) => {
  // No payment provider is connected yet: refuse to grant Pro (before any
  // subscription or isPro change) unless demo payments were explicitly
  // enabled for non-production local development.
  if (!demoPaymentsEnabled()) {
    return paymentsUnavailable(res);
  }
  try {
    const { plan, paymentMethod, transactionId } = req.body;
    const userId = req.user.id || req.user._id;

    // Validation
    if (!['pro_monthly', 'pro_yearly'].includes(plan)) {
      return res.status(400).json({ 
        success: false, 
        error: 'Invalid plan' 
      });
    }

    if (!paymentMethod || !transactionId) {
      return res.status(400).json({ 
        success: false, 
        error: 'Payment information required' 
      });
    }

    // Check existing subscription
    let subscription = await Subscription.findOne({ userId });
    const currentUser = await User.findById(userId).select('country');

    const currency = currentUser?.country === 'US' ? 'USD' : 'INR';
    const amount = plan === 'pro_monthly' 
      ? (currency === 'INR' ? 499 : 9.99)
      : (currency === 'INR' ? 4999 : 99.99);

    const duration = plan === 'pro_monthly' ? 30 : 365; // days
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + duration);

    if (subscription) {
      // Update existing subscription
      subscription.plan = plan;
      subscription.status = 'active';
      subscription.startDate = new Date();
      subscription.endDate = endDate;
      subscription.paymentMethod = paymentMethod;
      subscription.transactionId = transactionId;
      subscription.amount = amount;
      subscription.currency = currency;
      subscription.autoRenew = true;
      subscription.features = {
        unlimitedTrips: true,
        prioritySupport: true,
        advancedAnalytics: true,
        customBadge: true,
        adFree: true
      };

      await subscription.save();
    } else {
      // Create new subscription
      subscription = new Subscription({
        userId,
        plan,
        status: 'active',
        startDate: new Date(),
        endDate,
        paymentMethod,
        transactionId,
        amount,
        currency,
        features: {
          unlimitedTrips: true,
          prioritySupport: true,
          advancedAnalytics: true,
          customBadge: true,
          adFree: true
        }
      });

      await subscription.save();
    }

    // Update user's Pro status
    await User.findByIdAndUpdate(userId, { isPro: true });

    res.json({ success: true, data: subscription });
  } catch (error) {
    console.error('Subscribe Error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to process subscription' 
    });
  }
};

// Cancel subscription
exports.cancelSubscription = async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;

    const subscription = await Subscription.findOne({ userId });

    if (!subscription) {
      return res.status(404).json({ 
        success: false, 
        error: 'No active subscription found' 
      });
    }

    if (subscription.status === 'cancelled') {
      return res.status(400).json({ 
        success: false, 
        error: 'Subscription is already cancelled' 
      });
    }

    // Cancel subscription (will remain active until end date)
    subscription.autoRenew = false;
    subscription.cancelledAt = new Date();

    await subscription.save();

    res.json({ 
      success: true, 
      data: subscription,
      message: 'Subscription cancelled. You will retain Pro features until the end of your billing period.'
    });
  } catch (error) {
    console.error('Cancel Subscription Error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to cancel subscription' 
    });
  }
};

// Reactivate subscription
exports.reactivateSubscription = async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;

    const subscription = await Subscription.findOne({ userId });

    if (!subscription) {
      return res.status(404).json({ 
        success: false, 
        error: 'No subscription found' 
      });
    }

    if (subscription.status === 'active' && subscription.autoRenew) {
      return res.status(400).json({ 
        success: false, 
        error: 'Subscription is already active' 
      });
    }

    // Reactivate
    subscription.autoRenew = true;
    subscription.cancelledAt = undefined;

    await subscription.save();

    res.json({ 
      success: true, 
      data: subscription,
      message: 'Subscription reactivated successfully'
    });
  } catch (error) {
    console.error('Reactivate Subscription Error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to reactivate subscription' 
    });
  }
};

module.exports = exports;
