const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Trip = require('../models/Trip');

// GET Global Search
router.get('/', async (req, res) => {
  try {
    const { q, type } = req.query;
    if (!q) return res.json({ users: [], trips: [] });

    // Use regex to do case-insensitive substring match
    const regex = new RegExp(q, 'i');
    
    let users = [];
    let trips = [];

    if (!type || type === 'users' || type === 'all') {
      users = await User.find({
        $or: [
          { username: regex },
          { name: regex }
        ]
      })
      .select('username name profilePhoto isVerified bio')
      .limit(10);
    }

    if (!type || type === 'trips' || type === 'all') {
      trips = await Trip.find({
        status: 'active',
        $or: [
          { title: regex },
          { locationName: regex },
          { description: regex }
        ]
      })
      .populate('createdBy', 'username name profilePhoto isVerified')
      .limit(10);
    }

    res.json({ users, trips });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
