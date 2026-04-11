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
    
    let trips = await Trip.find()
      .populate('createdBy', 'username email profilePhoto')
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

// GET dashboard stats for current user
router.get('/dashboard/me', verifyToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const User = require('../models/User'); // ensure populated
    
    const hosted = await Trip.find({ createdBy: userId })
      .populate('pendingRequests.userId', 'username profilePhoto')
      .populate('acceptedMembers', 'username profilePhoto')
      .sort({ createdAt: -1 });
    
    const incomingRequests = [];
    hosted.forEach(trip => {
      if (trip.pendingRequests && trip.pendingRequests.length > 0) {
        trip.pendingRequests.forEach(r => {
          if (r.userId) {
            incomingRequests.push({
              tripId: trip._id,
              tripName: trip.title || trip.locationName,
              requester: r.userId,
              message: r.message,
              requestedAt: r.requestedAt
            });
          }
        });
      }
    });

    const pendingSent = await Trip.find({ 'pendingRequests.userId': userId })
      .populate('createdBy', 'username profilePhoto')
      .sort({ createdAt: -1 });

    const joined = await Trip.find({ acceptedMembers: userId })
      .populate('createdBy', 'username profilePhoto')
      .populate('acceptedMembers', 'username profilePhoto')
      .sort({ createdAt: -1 });
      
    res.json({
      hosted,
      incomingRequests,
      pendingSent,
      joined
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// GET specific trip details
router.get('/:id', async (req, res) => {
  try {
    const trip = await Trip.findById(req.params.id)
      .populate('createdBy', 'username email profilePhoto')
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
    const { title, locationName, coordinates, date, membersCount, description, budget, imageUrl } = req.body;
    
    if (!title || !locationName || !date || !membersCount || budget === undefined) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    if (!coordinates?.lat || !coordinates?.lng) {
      return res.status(400).json({ message: "Location not selected properly" });
    }
    
    const newTrip = new Trip({
      createdBy: req.user.id,
      title,
      locationName,
      coordinates,
      date: new Date(date),
      membersCount: Number(membersCount),
      description,
      budget: Number(budget),
      imageUrl
    });
    
    await newTrip.save();
    
    const User = require('../models/User');
    await User.findByIdAndUpdate(req.user.id, { $push: { tripsCreated: newTrip._id } });
    
    res.status(201).json(newTrip);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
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
    
    // Create Notification for host
    const Notification = require('../models/Notification');
    const newNotif = new Notification({
      userId: trip.createdBy,
      senderId: req.user.id,
      type: 'join_request',
      message: `wants to join your trip: ${trip.title || trip.locationName}`,
      tripId: trip._id
    });
    await newNotif.save();
    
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
    
    const Notification = require('../models/Notification');
    await Notification.findOneAndDelete({
      tripId: tripId,
      senderId: requesterId,
      type: 'join_request'
    });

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

// POST Leave a Trip
router.post('/:id/leave', verifyToken, async (req, res) => {
  try {
    const tripId = req.params.id;
    const trip = await Trip.findById(tripId);
    if (!trip) return res.status(404).json({ error: 'Trip not found' });
    
    // Host cannot leave their own trip, they must delete it
    if (trip.createdBy.toString() === req.user.id) {
       return res.status(400).json({ error: 'Hosts cannot leave. You must delete the trip.' });
    }
    
    // Remove from accepted list
    trip.acceptedMembers = trip.acceptedMembers.filter(id => id.toString() !== req.user.id);
    await trip.save();
    
    res.json({ message: 'You have left the trip.' });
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
