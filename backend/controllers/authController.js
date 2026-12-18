const User = require('../models/User');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const { getJwtSecret } = require('../config/jwt');
const JWT_SECRET = getJwtSecret();

exports.signup = async (req, res) => {
  try {
    const { username, email, password, name, interests, preferredDestinations, country } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ error: 'Username, email, and password are required' });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const cleanUsername = String(username).trim();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ error: 'Please provide a valid email address' });
    }
    if (cleanUsername.length < 3 || cleanUsername.length > 30) {
      return res.status(400).json({ error: 'Username must be between 3 and 30 characters' });
    }
    if (typeof password !== 'string' || password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters long' });
    }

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
    if (!user.password) {
      return res.status(400).json({ error: 'This account uses Google sign-in. Please continue with Google.' });
    }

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

// Sign in with Google (Google Identity Services ID-token flow).
// Requires GOOGLE_CLIENT_ID in the environment; returns 503 until configured.
exports.googleLogin = async (req, res) => {
  try {
    const { credential } = req.body || {};
    if (!credential) {
      return res.status(400).json({ error: 'Google credential is required' });
    }
    const clientId = process.env.GOOGLE_CLIENT_ID;
    if (!clientId) {
      return res.status(503).json({ error: 'Google sign-in is not configured' });
    }

    const { OAuth2Client } = require('google-auth-library');
    const client = new OAuth2Client(clientId);
    let payload;
    try {
      const ticket = await client.verifyIdToken({ idToken: credential, audience: clientId });
      payload = ticket.getPayload();
    } catch {
      return res.status(401).json({ error: 'Invalid Google credential' });
    }
    if (!payload || !payload.email || payload.email_verified !== true) {
      return res.status(401).json({ error: 'Google account email is not verified' });
    }

    const email = String(payload.email).trim().toLowerCase();
    let user = await User.findOne({ googleId: payload.sub });
    if (!user) {
      user = await User.findOne({ email });
      if (user) {
        // Link Google to the existing email/password account.
        user.googleId = payload.sub;
        user.authProvider = user.password ? 'both' : 'google';
        if (!user.name && payload.name) user.name = payload.name;
        if (!user.profilePhoto && payload.picture) user.profilePhoto = payload.picture;
        await user.save();
      }
    }
    if (!user) {
      const base = (email.split('@')[0] || 'traveller').replace(/[^a-zA-Z0-9_]/g, '').slice(0, 24) || 'traveller';
      let username = base;
      let suffix = 0;
      while (await User.findOne({ username })) {
        suffix += 1;
        username = `${base}${suffix}`;
      }
      user = await new User({
        username,
        email,
        googleId: payload.sub,
        authProvider: 'google',
        name: payload.name || '',
        profilePhoto: payload.picture || '',
        isVerified: true,
      }).save();
    }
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
    res.status(200).json({ message: 'Logged in with Google successfully', token, user: userResponse });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
