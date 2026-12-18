const express = require('express');
const router = express.Router();
const Trip = require('../models/Trip');
const Message = require('../models/Message');
const authRouter = require('./auth');
const verifyToken = authRouter.verifyToken;

function getDistanceFromLatLonInKm(lat1, lon1, lat2, lon2) {
  const R = 6371; // Radius of the earth in km
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * 
    Math.sin(dLon / 2) * Math.sin(dLon / 2); 
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)); 
  return R * c; // Distance in km
}

// GET all trips for discovery map (with optional geo-radius filter)
router.get('/', async (req, res) => {
  try {
    const { lat, lng, radius } = req.query;

    // Discovery shows active, upcoming trips only. Archived/past trips are
    // kept in the database (see cron/tripCleanup.js) but hidden here.
    // `status: { $ne: 'archived' }` also matches legacy trips with no status.
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const filter = req.query.includeArchived === 'true'
      ? {}
      : { status: { $ne: 'archived' }, date: { $gte: startOfToday } };

    let trips = await Trip.find(filter)
      .populate('createdBy', 'username email photoUrl')
      .populate('pendingRequests.userId', 'username')
      .populate('acceptedMembers', 'username');

    if (lat && lng && radius) {
      const userLat = parseFloat(lat);
      const userLng = parseFloat(lng);
      const maxRadius = parseFloat(radius);
      
      trips = trips.filter(trip => {
        if (!trip.coordinates || trip.coordinates.lat === undefined) return true;
        const dist = getDistanceFromLatLonInKm(userLat, userLng, trip.coordinates.lat, trip.coordinates.lng);
        return dist <= maxRadius;
      });
    }

    res.json(trips);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET specific trip details
router.get('/:id', async (req, res) => {
  try {
    const trip = await Trip.findById(req.params.id)
      .populate('createdBy', 'username email photoUrl')
      .populate('pendingRequests.userId', 'username')
      .populate('acceptedMembers', 'username');
    if (!trip) return res.status(404).json({ error: 'Trip not found' });
    res.json(trip);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST Create new trip
router.post('/', verifyToken, async (req, res) => {
  try {
    const { title, locationName, coordinates, date, membersCount, description, budget, imageUrl } = req.body || {};

    if (!title || !locationName || !date) {
      return res.status(400).json({ error: 'Title, location name and date are required' });
    }
    if (!coordinates || typeof coordinates.lat !== 'number' || typeof coordinates.lng !== 'number') {
      return res.status(400).json({ error: 'Valid coordinates (lat and lng) are required' });
    }
    if (Number.isNaN(Date.parse(date))) {
      return res.status(400).json({ error: 'Please provide a valid trip date' });
    }
    if (membersCount !== undefined && (!Number.isInteger(membersCount) || membersCount < 1)) {
      return res.status(400).json({ error: 'Members count must be a whole number of at least 1' });
    }
    if (budget !== undefined && (typeof budget !== 'number' || budget < 0)) {
      return res.status(400).json({ error: 'Budget must be a number of 0 or more' });
    }

    const newTrip = new Trip({
      createdBy: req.user.id,
      title,
      locationName,
      coordinates,
      date,
      membersCount,
      description,
      budget,
      imageUrl
    });
    
    await newTrip.save();
    
    const User = require('../models/User');
    await User.findByIdAndUpdate(req.user.id, { $push: { tripsCreated: newTrip._id } });
    
    res.status(201).json(newTrip);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST Join Request
router.post('/:id/request', verifyToken, async (req, res) => {
  try {
    const tripId = req.params.id;
    const { message } = req.body;
    
    const trip = await Trip.findById(tripId);
    if (!trip) return res.status(404).json({ error: 'Trip not found' });
    
    // Check if creator
    if (trip.createdBy.toString() === req.user.id) {
      return res.status(400).json({ error: 'Host cannot request to join their own trip' });
    }
    
    // Check if already accepted or pending
    const isPending = trip.pendingRequests.some(r => r.userId.toString() === req.user.id);
    const isAccepted = trip.acceptedMembers.some(id => id.toString() === req.user.id);
    
    if (isPending || isAccepted) {
      return res.status(400).json({ error: 'Request already exists or accepted' });
    }

    trip.pendingRequests.push({ userId: req.user.id, message });
    await trip.save();
    
    res.json({ message: 'Request sent successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST Accept/Reject Join Request
router.post('/:id/respond', verifyToken, async (req, res) => {
  try {
    const tripId = req.params.id;
    const { requesterId, action } = req.body; // action: 'accept' or 'reject'
    
    const trip = await Trip.findById(tripId);
    if (!trip) return res.status(404).json({ error: 'Trip not found' });
    
    // Only creator can respond
    if (trip.createdBy.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Only the host can respond to requests' });
    }
    
    // Remove from pending
    trip.pendingRequests = trip.pendingRequests.filter(r => r.userId.toString() !== requesterId);
    
    if (action === 'accept') {
      trip.acceptedMembers.push(requesterId);
    }
    
    await trip.save();
    res.json({ message: `Request ${action}ed` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET Chat History for Trip
router.get('/:id/chat', verifyToken, async (req, res) => {
  try {
    const tripId = req.params.id;
    const trip = await Trip.findById(tripId);
    if (!trip) return res.status(404).json({ error: 'Trip not found' });
    
    const isHost = trip.createdBy.toString() === req.user.id;
    const isAccepted = trip.acceptedMembers.some(id => id.toString() === req.user.id);
    
    if (!isHost && !isAccepted) {
      return res.status(403).json({ error: 'Access denied: You must be accepted to view chat.' });
    }
    
    const messages = await Message.find({ tripId }).populate('senderId', 'username').sort('createdAt');
    res.json(messages);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE a trip
router.delete('/:id', verifyToken, async (req, res) => {
  try {
    const trip = await Trip.findById(req.params.id);
    if (!trip) return res.status(404).json({ error: 'Trip not found' });
    
    // Only creator can delete
    if (trip.createdBy.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Only the host can delete this trip' });
    }
    
    await Trip.findByIdAndDelete(req.params.id);
    // Optionally delete associated messages
    await Message.deleteMany({ tripId: req.params.id });
    
    res.json({ message: 'Trip deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
