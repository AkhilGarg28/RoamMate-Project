const User = require('../models/User');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'roammate_secret_key_123';

exports.signup = async (req, res) => {
  try {
    const { username, email, password, name, interests, preferredDestinations, country } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ error: 'Username, email, and password are required' });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const cleanUsername = String(username).trim();

    const existingUser = await User.findOne({ $or: [{ email: cleanEmail }, { username: cleanUsername }] });
    if (existingUser) {
      return res.status(400).json({ error: 'User already exists' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = new User({
      username: cleanUsername,
      email: cleanEmail,
      password: hashedPassword,
      name: name || '',
      interests: interests || [],
      preferences: {
        interests: interests || [],
        preferredDestinations: preferredDestinations || []
      },
      country: country || ''
    });
    
    await newUser.save();
    
    const userResponse = {
      id: newUser._id,
      _id: newUser._id,
      username: newUser.username,
      email: newUser.email,
      name: newUser.name,
      bio: newUser.bio || '',
      profilePhoto: newUser.profilePhoto,
      travelDNA: newUser.travelDNA,
      interests: newUser.interests,
      preferences: newUser.preferences,
      country: newUser.country,
      isVerified: newUser.isVerified,
      isPro: newUser.isPro,
      savedTrips: newUser.savedTrips || []
    };
    const token = jwt.sign({ id: newUser._id, username: newUser.username }, JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json({ message: 'User created successfully', token, user: userResponse });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const user = await User.findOne({ email: String(email).trim().toLowerCase() });
    if (!user) return res.status(400).json({ error: 'Invalid credentials' });

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) return res.status(400).json({ error: 'Invalid credentials' });

    if (user.flagged) {
      return res.status(403).json({ error: 'Account suspended for violating terms.' });
    }

    const userResponse = {
      id: user._id,
      _id: user._id,
      username: user.username,
      email: user.email,
      name: user.name || '',
      bio: user.bio || '',
      profilePhoto: user.profilePhoto,
      travelDNA: user.travelDNA,
      interests: user.interests,
      preferences: user.preferences,
      country: user.country || '',
      isVerified: user.isVerified,
      isPro: user.isPro,
      savedTrips: user.savedTrips || []
    };
    const token = jwt.sign({ id: user._id, username: user.username }, JWT_SECRET, { expiresIn: '7d' });
    res.status(200).json({ message: 'Logged in successfully', token, user: userResponse });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
