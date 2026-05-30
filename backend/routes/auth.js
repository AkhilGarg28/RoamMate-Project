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
    const verified = jwt.verify(token.replace('Bearer ', ''), JWT_SECRET);
    req.user = verified;
    next();
  } catch (error) {
    res.status(400).json({ error: 'Invalid token' });
  }
};

// Signup
router.post('/signup', authController.signup);

// Login
router.post('/login', authController.login);

router.verifyToken = verifyToken;

module.exports = router;
