const express = require('express');
const router = express.Router();
const Trip = require('../models/Trip');
const Message = require('../models/Message');
const Expense = require('../models/Expense');
const authRouter = require('./auth');
const verifyToken = authRouter.verifyToken;
const { getCache, setCache, clearCache } = require('../utils/cache');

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

// GET all trips for discovery map (with optional geo-radius filter & caching)
router.get('/', async (req, res) => {
  try {
    const { lat, lng, radius } = req.query;
    
    // Include query parameters in cache key so different searches are cached separately
    const cacheKey = `trips_all_${lat || ''}_${lng || ''}_${radius || ''}`;
    const cachedData = getCache(cacheKey);
    if (cachedData) return res.json(cachedData);

    let trips = await Trip.find({ status: 'active' })
      .populate('createdBy', 'username name profilePhoto isVerified email')
      .populate('pendingRequests.userId', 'username')
      .populate('acceptedMembers', 'username')
      .sort('-createdAt');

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

    setCache(cacheKey, trips, 30); // 30 seconds ttl
    res.json(trips);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET recommended trips (with caching per user)
router.get('/recommended', verifyToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const cacheKey = `trips_recommended_${userId}`;
    
    const cachedData = getCache(cacheKey);
    if (cachedData) return res.json(cachedData);

    const User = require('../models/User');
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ error: "User not found" });

    // Ensure we don't recommend trips the user created or is already a part of
    let potentialTrips = await Trip.find({ 
      createdBy: { $ne: userId },
      acceptedMembers: { $ne: userId },
      status: 'active'
    })
      .populate('createdBy', 'username email profilePhoto')
      .populate('pendingRequests.userId', 'username')
      .populate('acceptedMembers', 'username');

    // Calculate score
    const userBudgetLevel = user.preferences?.budget || '';
    const budgetMap = { 'Low': 1, 'Medium': 2, 'High': 3 };
    const uBudgetVal = budgetMap[userBudgetLevel] || 0;

    const userInterests = user.preferences?.interests || [];

    const scoredTrips = potentialTrips.map(trip => {
      let score = 0;

      // 1. Budget match (40%)
      if (uBudgetVal === 0) {
         score += 20; 
      } else {
         let tBudgetVal = trip.budget < 5000 ? 1 : (trip.budget < 15000 ? 2 : 3);
         score += (1 - Math.abs(uBudgetVal - tBudgetVal) / 2) * 40; 
      }

      // 2. Interest Match (40%)
      if (userInterests.length > 0 && trip.tags && trip.tags.length > 0) {
        let intersection = userInterests.filter(i => trip.tags.includes(i)).length;
        score += (intersection / Math.max(userInterests.length, 1)) * 40;
      } else {
        score += 10;
      }

      // 3. Distance Match (20%)
      const { lat, lng } = req.query;
      if (lat && lng && trip.coordinates?.lat) {
         const dist = getDistanceFromLatLonInKm(parseFloat(lat), parseFloat(lng), trip.coordinates.lat, trip.coordinates.lng);
         score += Math.max(0, 20 - (dist / 50)); 
      } else {
         score += 10;
      }

      return { trip, score };
    });

    // Sort descending by score
    scoredTrips.sort((a, b) => b.score - a.score);

    const result = scoredTrips.slice(0, 5).map(i => i.trip);
    setCache(cacheKey, result, 120); // Cache for 2 minutes
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET dashboard stats for current user
router.get('/dashboard/me', verifyToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const User = require('../models/User'); 
    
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

// GET single trip (with caching)
router.get('/:id', async (req, res) => {
  try {
    const cacheKey = `trip_${req.params.id}`;
    const cachedData = getCache(cacheKey);
    if (cachedData) return res.json(cachedData);

    const trip = await Trip.findById(req.params.id)
      .populate('createdBy', 'username email profilePhoto')
      .populate('pendingRequests.userId', 'username')
      .populate('acceptedMembers', 'username');
    if (!trip) return res.status(404).json({ error: 'Trip not found' });
    
    setCache(cacheKey, trip, 60);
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
    
    clearCache('trips_');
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
    
    clearCache('trips_');
    res.json({ message: 'Trip deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// EXPENSE ROUTES

// GET expenses for a trip
router.get('/:id/expenses', verifyToken, async (req, res) => {
  try {
    const expenses = await Expense.find({ tripId: req.params.id })
      .populate('paidBy', 'username profilePhoto')
      .populate('splitAmong', 'username profilePhoto')
      .sort('-createdAt');
    res.json(expenses);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST expense for a trip
router.post('/:id/expenses', verifyToken, async (req, res) => {
  try {
    const tripId = req.params.id;
    const { title, amount, currency, splitAmong } = req.body;
    
    // Default to split among all if not provided
    let finalSplitAmong = splitAmong;
    if (!finalSplitAmong || finalSplitAmong.length === 0) {
      const trip = await Trip.findById(tripId);
      finalSplitAmong = [trip.createdBy, ...trip.acceptedMembers];
    }

    const expense = new Expense({
      tripId,
      title,
      amount,
      currency,
      paidBy: req.user.id,
      splitAmong: finalSplitAmong
    });

    await expense.save();
    res.status(201).json(expense);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT settle expense
router.put('/:id/expenses/:expenseId/settle', verifyToken, async (req, res) => {
  try {
    const expense = await Expense.findByIdAndUpdate(
      req.params.expenseId,
      { settled: true },
      { new: true }
    );
    res.json(expense);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST save trip (wishlist)
router.post('/:id/save', verifyToken, async (req, res) => {
  try {
    const User = require('../models/User');
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: "User not found" });

    const tripId = req.params.id;
    const index = user.savedTrips.indexOf(tripId);
    
    let isSaved = false;
    if (index > -1) {
      user.savedTrips.splice(index, 1);
    } else {
      user.savedTrips.push(tripId);
      isSaved = true;
    }
    
    await user.save();
    res.json({ success: true, isSaved });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST AI Itinerary Generator (F-16)
router.post('/:id/itinerary', verifyToken, async (req, res) => {
  try {
    const trip = await Trip.findById(req.params.id);
    if (!trip) return res.status(404).json({ error: 'Trip not found' });
    
    const { days } = req.body;
    let numDays = days || 3;
    if (numDays > 14) numDays = 14;

    // Simulated AI response
    const itinerary = [];
    for (let i = 1; i <= numDays; i++) {
        itinerary.push({
            day: i,
            title: `Exploration Day ${i} in ${trip.locationName}`,
            activities: [
                "Morning: Visit the central plaza and enjoy local breakfast.",
                "Afternoon: Guided tour of historical monuments.",
                "Evening: Sunset dining experience followed by local nightlife."
            ]
        });
    }

    trip.itinerary = itinerary;
    await trip.save();
    clearCache(`trip_${trip._id}`);

    res.json({ success: true, itinerary });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET Smart Budget Predictor (F-17)
router.get('/:id/budget-confidence', verifyToken, async (req, res) => {
  try {
    const trip = await Trip.findById(req.params.id);
    if (!trip) return res.status(404).json({ error: 'Trip not found' });
    if (!trip.budget) return res.json({ confidence: 0, suggestion: 'No budget set.' });

    // Heuristics based logic
    // We would historically check if similar trips in this location have budgets around the same.
    // For demo, we just generate a mock confidence based on budget amount.
    let confidenceScore = 85; 
    let suggestion = "Looks well-planned!";
    
    if (trip.budget < 5000) {
      confidenceScore = 40;
      suggestion = "This budget seems extremely low for the location. Consider revising.";
    } else if (trip.budget > 50000) {
      confidenceScore = 95;
      suggestion = "You have a comfortable budget for this trip.";
    }

    res.json({ confidence: confidenceScore, suggestion });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
