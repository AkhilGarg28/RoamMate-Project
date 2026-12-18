const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const authController = require('../controllers/authController');

const { getJwtSecret } = require('../config/jwt');
const JWT_SECRET = getJwtSecret();

// Reusable middleware for protecting routes
const verifyToken = (req, res, next) => {
  const token = req.header('Authorization');
  if (!token) return res.status(401).json({ error: 'Access denied' });
  try {
    const rawToken = token.replace(/^Bearer\s+/i, '').trim();
    const verified = jwt.verify(rawToken, JWT_SECRET);
    const normalizedId = verified.id || verified._id;
    req.user = {
      ...verified,
      id: normalizedId,
      _id: normalizedId
    };
    next();
  } catch (error) {
    res.status(401).json({ error: 'Invalid token' });
  }
};

// Simple in-memory rate limiter for auth endpoints (per IP).
// Note: single-instance only; use Redis if the backend ever scales out.
const authAttempts = new Map();
const authRateLimit = (req, res, next) => {
  const key = req.ip || req.socket?.remoteAddress || 'unknown';
  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  const maxAttempts = 30;
  const entry = authAttempts.get(key) || { count: 0, resetAt: now + windowMs };
  if (now > entry.resetAt) { entry.count = 0; entry.resetAt = now + windowMs; }
  entry.count += 1;
  authAttempts.set(key, entry);
  if (entry.count > maxAttempts) {
    return res.status(429).json({ error: 'Too many attempts. Please try again in a few minutes.' });
  }
  next();
};

// Signup
router.post('/signup', authRateLimit, authController.signup);

// Login
router.post('/login', authRateLimit, authController.login);

// Sign in with Google
router.post('/google', authRateLimit, authController.googleLogin);

router.verifyToken = verifyToken;

module.exports = router;
