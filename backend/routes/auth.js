const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const authController = require('../controllers/authController');

const JWT_SECRET = process.env.JWT_SECRET || 'roammate_secret_key_123';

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

// Signup
router.post('/signup', authController.signup);

// Login
router.post('/login', authController.login);

router.verifyToken = verifyToken;

module.exports = router;
