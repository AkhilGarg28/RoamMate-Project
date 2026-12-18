const express = require('express');
const router = express.Router();
const User = require('../models/User');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');

// JWT secret must come from the environment in production. The dev-only
// fallback below exists so local development works out of the box; it is
// public knowledge (it is in this repo) and must never sign real tokens.
let JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET environment variable is required in production');
  }
  console.warn('WARNING: JWT_SECRET is not set; using an insecure dev-only fallback. Set JWT_SECRET in backend/.env.');
  JWT_SECRET = 'dev-only-insecure-secret-do-not-use-in-production';
}

// Reusable middleware for protecting routes
const verifyToken = (req, res, next) => {
  const token = req.header('Authorization');
  if (!token) return res.status(401).json({ error: 'Access denied' });
  try {
    const verified = jwt.verify(token.replace('Bearer ', ''), JWT_SECRET);
    req.user = verified;
    next();
  } catch (error) {
    res.status(400).json({ error: 'Invalid token' });
  }
};

// Issue the same JWT + user shape for every auth method.
function authResponse(res, status, message, user) {
  const token = jwt.sign({ id: user._id, username: user.username }, JWT_SECRET, { expiresIn: '1d' });
  return res.status(status).json({
    message,
    token,
    user: { id: user._id, username: user.username, name: user.name, photoUrl: user.photoUrl },
  });
}

// Signup
router.post('/signup', async (req, res) => {
  try {
    const { username, email, password } = req.body || {};

    if (!username || !email || !password) {
      return res.status(400).json({ error: 'Username, email and password are required' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Please provide a valid email address' });
    }
    if (typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long' });
    }

    const existingUser = await User.findOne({ $or: [{ email: email.toLowerCase() }, { username }] });
    if (existingUser) {
      if (existingUser.email === email.toLowerCase() && existingUser.googleId && !existingUser.password) {
        return res.status(400).json({ error: 'This email is registered with Google. Please use "Sign in with Google".' });
      }
      return res.status(400).json({ error: 'User already exists' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = new User({
      username,
      email,
      password: hashedPassword
    });
    
    await newUser.save();

    return authResponse(res, 201, 'User created successfully', newUser);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(400).json({ error: 'Invalid credentials' });

    if (!user.password) {
      return res.status(400).json({ error: 'This account uses Google sign-in. Please use "Sign in with Google".' });
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) return res.status(400).json({ error: 'Invalid credentials' });

    return authResponse(res, 200, 'Logged in successfully', user);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Sign in with Google (Google Identity Services ID-token flow).
// The frontend sends the ID token (`credential`) it received from Google;
// we verify its signature/audience here. No client secret is involved.
router.post('/google', async (req, res) => {
  try {
    const { credential } = req.body || {};
    if (!credential) {
      return res.status(400).json({ error: 'Google credential is required' });
    }

    const clientId = process.env.GOOGLE_CLIENT_ID;
    if (!clientId) {
      return res.status(503).json({ error: 'Google sign-in is not configured' });
    }

    let payload;
    try {
      const client = new OAuth2Client(clientId);
      const ticket = await client.verifyIdToken({ idToken: credential, audience: clientId });
      payload = ticket.getPayload();
    } catch (err) {
      return res.status(401).json({ error: 'Invalid Google credential' });
    }

    if (!payload || !payload.email || payload.email_verified !== true) {
      return res.status(401).json({ error: 'Google account email is not verified' });
    }

    const email = payload.email.toLowerCase();
    const googleId = payload.sub;

    // 1) Returning Google user.
    let user = await User.findOne({ googleId });

    // 2) Existing local account with the same (verified) email: link it.
    if (!user) {
      user = await User.findOne({ email });
      if (user) {
        user.googleId = googleId;
        user.authProvider = user.password ? 'both' : 'google';
        if (!user.name && payload.name) user.name = payload.name;
        if (payload.picture && (!user.photoUrl || user.photoUrl.includes('ui-avatars.com'))) {
          user.photoUrl = payload.picture;
        }
        user.isVerified = true;
        await user.save();
      }
    }

    // 3) Brand-new user: create a Google-only account.
    if (!user) {
      const base = (email.split('@')[0] || 'traveller')
        .toLowerCase()
        .replace(/[^a-z0-9_]/g, '')
        .slice(0, 20) || 'traveller';
      let username = base;
      for (let suffix = 1; await User.exists({ username }); suffix += 1) {
        username = `${base}${suffix}`;
      }
      user = new User({
        username,
        email,
        googleId,
        authProvider: 'google',
        name: payload.name || username,
        photoUrl: payload.picture || undefined,
        isVerified: true,
      });
      await user.save();
      return authResponse(res, 201, 'Account created with Google', user);
    }

    return authResponse(res, 200, 'Logged in with Google', user);
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

// Export middleware for use in other files
router.verifyToken = verifyToken;

module.exports = router;
