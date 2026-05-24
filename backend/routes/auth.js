const express = require('express');
const router = express.Router();
const User = require('../models/User');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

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
router.post('/signup', async (req, res) => {
  try {
    const { username, email, password } = req.body;

    const existingUser = await User.findOne({ $or: [{ email }, { username }] });
    if (existingUser) {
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
    
    const userResponse = {
      id: newUser._id,
      username: newUser.username,
      email: newUser.email,
      profilePhoto: newUser.profilePhoto,
      travelDNA: newUser.travelDNA,
      interests: newUser.interests,
      isPro: newUser.isPro
    };
    const token = jwt.sign({ id: newUser._id, username: newUser.username }, JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json({ message: 'User created successfully', token, user: userResponse });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ error: 'Invalid credentials' });

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) return res.status(400).json({ error: 'Invalid credentials' });

    if (user.flagged) {
      return res.status(403).json({ error: 'Account suspended for violating terms.' });
    }

    const userResponse = {
      id: user._id,
      username: user.username,
      email: user.email,
      profilePhoto: user.profilePhoto,
      travelDNA: user.travelDNA,
      interests: user.interests,
      isPro: user.isPro
    };
    const token = jwt.sign({ id: user._id, username: user.username }, JWT_SECRET, { expiresIn: '7d' });
    res.status(200).json({ message: 'Logged in successfully', token, user: userResponse });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Export middleware for use in other files
router.verifyToken = verifyToken;

module.exports = router;
