const User = require('../models/User');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'roammate_secret_key_123';

exports.signup = async (req, res) => {
  try {
    const { username, email, password, name, interests, preferredDestinations, country } = req.body;

    const existingUser = await User.findOne({ $or: [{ email }, { username }] });
    if (existingUser) {
      return res.status(400).json({ error: 'User already exists' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = new User({
      username,
      email,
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
      username: newUser.username,
      email: newUser.email,
      name: newUser.name,
      profilePhoto: newUser.profilePhoto,
      travelDNA: newUser.travelDNA,
      interests: newUser.interests,
      preferences: newUser.preferences,
      country: newUser.country,
      isPro: newUser.isPro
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
};
