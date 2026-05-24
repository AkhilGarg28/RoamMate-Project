const express = require('express');
const router = express.Router();
const authRouter = require('./auth');
const verifyToken = authRouter.verifyToken;
const User = require('../models/User');

// POST create checkout session
router.post('/checkout-session', verifyToken, async (req, res) => {
  try {
    // Scaffold for Stripe checkout
    // In production:
    // const session = await stripe.checkout.sessions.create({
    //   payment_method_types: ['card'],
    //   line_items: [{ price: 'price_123...', quantity: 1 }],
    //   mode: 'subscription',
    //   success_url: 'http://localhost:5173/payment/success',
    //   cancel_url: 'http://localhost:5173/payment/cancel',
    //   client_reference_id: req.user.id
    // });
    // res.json({ url: session.url });

    // Mock response for scaffold:
    // Automatically upgrade to pro for demo purposes
    const user = await User.findById(req.user.id);
    if (user) {
      user.isPro = true;
      await user.save();
    }

    res.json({ url: '/payment/success?mock=true' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
