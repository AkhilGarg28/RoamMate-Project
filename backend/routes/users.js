const express = require('express');
const router = express.Router();
const User = require('../models/User');
const authRouter = require('./auth');

// Note: we extract verifyToken directly from authRouter logic or re-import it
// Since auth.js exports it: router.verifyToken = verifyToken;
const verifyToken = authRouter.verifyToken;
const multer = require('multer');
const path = require('path');

// Setup multer storage
const storage = multer.diskStorage({
  destination: function(req, file, cb) {
    cb(null, 'uploads/');
  },
  filename: function(req, file, cb) {
    cb(null, Date.now() + path.extname(file.originalname));
  }
});
const upload = multer({ 
  storage,
  limits: { fileSize: 20 * 1024 * 1024 } // 20MB
});

// GET Profile
router.get('/profile', verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .select('-password')
      .populate('savedTrips');
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT Profile
router.put('/profile', verifyToken, async (req, res) => {
  try {
    const { name, bio, profilePhoto, photoUrl, gallery, preferences } = req.body;
    const resolvedPhoto = profilePhoto !== undefined ? profilePhoto : photoUrl;
    const updatePayload = {
      ...(name !== undefined && { name }),
      ...(bio !== undefined && { bio }),
      ...(resolvedPhoto !== undefined && { profilePhoto: resolvedPhoto }),
      ...(gallery !== undefined && { gallery }),
      ...(preferences !== undefined && { preferences })
    };
    
    // Find and update
    const updatedUser = await User.findByIdAndUpdate(
      req.user.id,
      { $set: updatePayload },
      { new: true, runValidators: true }
    ).select('-password');
    
    if (!updatedUser) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    res.json(updatedUser);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Single Image Upload (returns URL)
router.post('/upload', verifyToken, upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  const fileUrl = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;
  res.json({ url: fileUrl });
});

// GET Search Users
router.get('/search', async (req, res) => {
  try {
    const { username } = req.query;
    if (!username) return res.json([]);
    const users = await User.find({ username: { $regex: username, $options: 'i' } })
                            .select('_id username name profilePhoto bio isVerified followers');
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET Public Profile by ID
router.get('/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('-password -email')
      .populate('followers', '_id username profilePhoto isVerified')
      .populate('following', '_id username profilePhoto isVerified')
      .populate('savedTrips')
      .populate('tripsCreated');
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST Toggle Follow
router.post('/:id/follow', verifyToken, async (req, res) => {
  try {
    const targetUserId = req.params.id;
    const currentUserId = req.user.id;
    
    if (targetUserId === currentUserId) return res.status(400).json({ error: "Cannot follow yourself" });

    const targetUser = await User.findById(targetUserId);
    const currentUser = await User.findById(currentUserId);
    
    if (!targetUser || !currentUser) return res.status(404).json({ error: "User not found" });

    const isFollowing = currentUser.following.includes(targetUserId);

    if (isFollowing) {
      // Unfollow
      currentUser.following.pull(targetUserId);
      targetUser.followers.pull(currentUserId);
    } else {
      // Follow
      currentUser.following.push(targetUserId);
      targetUser.followers.push(currentUserId);
    }

    await currentUser.save();
    await targetUser.save();

    res.json({ success: true, isFollowing: !isFollowing });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST Report User (F-04)
router.post('/:id/report', verifyToken, async (req, res) => {
  try {
    const targetUserId = req.params.id;
    const { reason } = req.body;
    
    // In a real app, save to an Admin Report collection.
    // For now we'll increment a report count or just flag them.
    const targetUser = await User.findById(targetUserId);
    if (!targetUser) return res.status(404).json({ error: "User not found" });

    // Flag immediately if reported (or maybe after X reports)
    targetUser.flagged = true;
    await targetUser.save();

    res.json({ success: true, message: "User reported successfully. Our team will review this." });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST Block User (F-04)
router.post('/:id/block', verifyToken, async (req, res) => {
  try {
    const targetUserId = req.params.id;
    const currentUserId = req.user.id;
    
    if (targetUserId === currentUserId) return res.status(400).json({ error: "Cannot block yourself" });

    const currentUser = await User.findById(currentUserId);
    if (!currentUser.blockedUsers.includes(targetUserId)) {
      currentUser.blockedUsers.push(targetUserId);
      
      // Also automatically unfollow if following
      currentUser.following.pull(targetUserId);
      const targetUser = await User.findById(targetUserId);
      if (targetUser) {
        targetUser.followers.pull(currentUserId);
        await targetUser.save();
      }
      
      await currentUser.save();
    }

    res.json({ success: true, message: "User blocked successfully." });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
