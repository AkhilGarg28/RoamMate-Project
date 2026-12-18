const Memory = require('../models/Memory');
const Trip = require('../models/Trip');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Configure multer for memory uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(__dirname, '../uploads/memories');
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'memory-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|mp4|mov|avi/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only images and videos are allowed'));
    }
  }
}).single('media');

// Create memory
exports.createMemory = async (req, res) => {
  upload(req, res, async (err) => {
    if (err) {
      return res.status(400).json({
        success: false,
        error: err.message || 'File upload error'
      });
    }

    try {
      const { tripId, type, caption, location } = req.body;
      const userId = req.user.id || req.user._id;

      // Validation
      if (!tripId || !type) {
        return res.status(400).json({
          success: false,
          error: 'Trip ID and type are required'
        });
      }

      // Check if user was part of the trip
      const trip = await Trip.findById(tripId);
      if (!trip) {
        return res.status(404).json({
          success: false,
          error: 'Trip not found'
        });
      }

      const isHost = trip.createdBy.toString() === userId.toString();
      const isMember = trip.acceptedMembers?.some(m => m.toString() === userId.toString());

      if (!isHost && !isMember) {
        return res.status(403).json({
          success: false,
          error: 'Only trip participants can add memories'
        });
      }

      // Create memory
      const memory = new Memory({
        tripId,
        userId,
        type,
        caption: caption || '',
        mediaUrl: req.file ? `/uploads/memories/${req.file.filename}` : null,
        location: location ? JSON.parse(location) : null
      });

      await memory.save();

      // Populate user info
      await memory.populate('userId', 'username name profilePhoto');

      res.json({ success: true, data: memory });
    } catch (error) {
      console.error('Create Memory Error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to create memory'
      });
    }
  });
};

// Get memories for a trip
exports.getTripMemories = async (req, res) => {
  try {
    const { tripId } = req.params;

    const memories = await Memory.find({ tripId })
      .populate('userId', 'username name profilePhoto')
      .populate('comments.userId', 'username name profilePhoto')
      .sort({ createdAt: -1 })
      .lean();

    res.json({ success: true, data: memories });
  } catch (error) {
    console.error('Get Trip Memories Error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch memories'
    });
  }
};

// Like memory
exports.likeMemory = async (req, res) => {
  try {
    const { memoryId } = req.params;
    const userId = req.user.id || req.user._id;

    const memory = await Memory.findById(memoryId);

    if (!memory) {
      return res.status(404).json({
        success: false,
        error: 'Memory not found'
      });
    }

    // Check if already liked
    const likeIndex = memory.likes.indexOf(userId);

    if (likeIndex > -1) {
      // Unlike
      memory.likes.splice(likeIndex, 1);
    } else {
      // Like
      memory.likes.push(userId);
    }

    await memory.save();

    res.json({ success: true, data: { likes: memory.likes.length } });
  } catch (error) {
    console.error('Like Memory Error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to like memory'
    });
  }
};

// Add comment to memory
exports.addComment = async (req, res) => {
  try {
    const { memoryId } = req.params;
    const { text } = req.body;
    const userId = req.user.id || req.user._id;

    if (!text || !text.trim()) {
      return res.status(400).json({
        success: false,
        error: 'Comment text is required'
      });
    }

    const memory = await Memory.findById(memoryId);

    if (!memory) {
      return res.status(404).json({
        success: false,
        error: 'Memory not found'
      });
    }

    // Add comment
    memory.comments.push({
      userId,
      text: text.trim()
    });

    await memory.save();

    // Populate and return
    await memory.populate('comments.userId', 'username name profilePhoto');

    res.json({ success: true, data: memory });
  } catch (error) {
    console.error('Add Comment Error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to add comment'
    });
  }
};

// Delete memory
exports.deleteMemory = async (req, res) => {
  try {
    const { memoryId } = req.params;
    const userId = req.user.id || req.user._id;

    const memory = await Memory.findById(memoryId);

    if (!memory) {
      return res.status(404).json({
        success: false,
        error: 'Memory not found'
      });
    }

    // Only creator can delete
    if (memory.userId.toString() !== userId.toString()) {
      return res.status(403).json({
        success: false,
        error: 'Only the creator can delete this memory'
      });
    }

    // Delete file if exists
    if (memory.mediaUrl) {
      const filePath = path.join(__dirname, '..', memory.mediaUrl);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }

    await Memory.findByIdAndDelete(memoryId);

    res.json({ success: true, message: 'Memory deleted successfully' });
  } catch (error) {
    console.error('Delete Memory Error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete memory'
    });
  }
};

module.exports = exports;
