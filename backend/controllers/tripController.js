const Trip = require('../models/Trip');
const Message = require('../models/Message');
const Expense = require('../models/Expense');
const Itinerary = require('../models/Itinerary');
const Memory = require('../models/Memory');
const User = require('../models/User');
const Notification = require('../models/Notification');
const TravelPassport = require('../models/TravelPassport');
const { getCache, setCache, clearCache } = require('../utils/cache');

const isTripParticipant = (trip, userId) => {
  if (!trip || !userId) return false;
  const uid = userId.toString();
  const hostId = (trip.createdBy?._id || trip.createdBy)?.toString();
  if (hostId === uid) return true;
  return (trip.acceptedMembers || []).some(m => (m._id || m).toString() === uid);
};

// Helper function for legacy fallback distance calculations (if needed)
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

// 1. GET all trips for discovery map (with GeoJSON $nearSphere & caching)
exports.getAllTrips = async (req, res) => {
  try {
    const { lat, lng, radius } = req.query;
    const cacheKey = `trips_all_${lat || ''}_${lng || ''}_${radius || ''}`;
    
    const cachedData = getCache(cacheKey);
    if (cachedData) return res.json(cachedData);

    let trips = [];

    if (lat && lng && radius) {
      const userLat = parseFloat(lat);
      const userLng = parseFloat(lng);
      const radiusKm = parseFloat(radius);
      const maxRadiusMeters = radiusKm * 1000;

      if (!Number.isNaN(userLat) && !Number.isNaN(userLng) && !Number.isNaN(radiusKm)) {
        try {
          trips = await Trip.find({
            status: 'active',
            location: {
              $nearSphere: {
                $geometry: {
                  type: 'Point',
                  coordinates: [userLng, userLat]
                },
                $maxDistance: maxRadiusMeters
              }
            }
          })
            .populate('createdBy', 'username name profilePhoto isVerified email')
            .populate('pendingRequests.userId', 'username')
            .populate('acceptedMembers', 'username');
        } catch (geoErr) {
          console.warn('Geo query fallback activated:', geoErr.message);
          const allActive = await Trip.find({ status: 'active' })
            .populate('createdBy', 'username name profilePhoto isVerified email')
            .populate('pendingRequests.userId', 'username')
            .populate('acceptedMembers', 'username')
            .sort('-createdAt');
          trips = allActive.filter(t => {
            if (!t.coordinates?.lat || !t.coordinates?.lng) return false;
            return getDistanceFromLatLonInKm(userLat, userLng, t.coordinates.lat, t.coordinates.lng) <= radiusKm;
          });
        }
      }
    }

    if (!lat || !lng || !radius) {
      trips = await Trip.find({ status: 'active' })
        .populate('createdBy', 'username name profilePhoto isVerified email')
        .populate('pendingRequests.userId', 'username')
        .populate('acceptedMembers', 'username')
        .sort('-createdAt');
    }

    setCache(cacheKey, trips, 30);
    res.json(trips);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// 2. GET recommended trips
exports.getRecommendedTrips = async (req, res) => {
  try {
    const userId = req.user.id;
    const cacheKey = `trips_recommended_${userId}`;
    
    const cachedData = getCache(cacheKey);
    if (cachedData) return res.json(cachedData);

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ error: "User not found" });

    let potentialTrips = await Trip.find({ 
      createdBy: { $ne: userId },
      acceptedMembers: { $ne: userId },
      status: 'active'
    })
      .populate('createdBy', 'username email profilePhoto')
      .populate('pendingRequests.userId', 'username')
      .populate('acceptedMembers', 'username');

    const userBudgetLevel = user.preferences?.budget || '';
    const budgetMap = { 'Low': 1, 'Medium': 2, 'High': 3 };
    const uBudgetVal = budgetMap[userBudgetLevel] || 0;
    const userInterests = user.preferences?.interests || [];

    const scoredTrips = potentialTrips.map(trip => {
      let score = 0;

      // Budget match (40%)
      if (uBudgetVal === 0) {
         score += 20; 
      } else {
         let tBudgetVal = trip.budget < 5000 ? 1 : (trip.budget < 15000 ? 2 : 3);
         score += (1 - Math.abs(uBudgetVal - tBudgetVal) / 2) * 40; 
      }

      // Interest Match (40%)
      if (userInterests.length > 0 && trip.tags && trip.tags.length > 0) {
        let intersection = userInterests.filter(i => trip.tags.includes(i)).length;
        score += (intersection / Math.max(userInterests.length, 1)) * 40;
      } else {
        score += 10;
      }

      // Distance Match (20%)
      const { lat, lng } = req.query;
      if (lat && lng && trip.coordinates?.lat) {
         const dist = getDistanceFromLatLonInKm(parseFloat(lat), parseFloat(lng), trip.coordinates.lat, trip.coordinates.lng);
         score += Math.max(0, 20 - (dist / 50)); 
      } else {
         score += 10;
      }

      return { trip, score };
    });

    scoredTrips.sort((a, b) => b.score - a.score);
    const result = scoredTrips.slice(0, 5).map(i => i.trip);
    
    setCache(cacheKey, result, 120);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// 3. GET dashboard info
exports.getDashboardMe = async (req, res) => {
  try {
    const userId = req.user.id;
    
    const hosted = await Trip.find({ createdBy: userId })
      .populate('createdBy', 'username name profilePhoto')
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
};

// 4. GET single trip
exports.getSingleTrip = async (req, res) => {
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
};

// 5. POST Create trip
exports.createTrip = async (req, res) => {
  try {
    const { title, locationName, coordinates, date, membersCount, description, budget, imageUrl, tags } = req.body;
    
    if (!title || !locationName || !date || !membersCount || budget === undefined) {
      return res.status(400).json({ message: "Missing required fields" });
    }
    if (typeof title !== 'string' || !title.trim() || title.trim().length > 120) {
      return res.status(400).json({ message: "Title must be between 1 and 120 characters" });
    }
    if (typeof locationName !== 'string' || !locationName.trim()) {
      return res.status(400).json({ message: "Location name is required" });
    }
    const tripDate = new Date(date);
    if (Number.isNaN(tripDate.getTime())) {
      return res.status(400).json({ message: "Please provide a valid trip date" });
    }
    const members = Number(membersCount);
    if (!Number.isInteger(members) || members < 1 || members > 100) {
      return res.status(400).json({ message: "Members count must be a whole number between 1 and 100" });
    }
    const budgetAmount = Number(budget);
    if (!Number.isFinite(budgetAmount) || budgetAmount < 0) {
      return res.status(400).json({ message: "Budget must be a non-negative number" });
    }

    const lat = Number(coordinates?.lat);
    const lng = Number(coordinates?.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return res.status(400).json({ message: "Location not selected properly" });
    }
    
    const newTrip = new Trip({
      createdBy: req.user.id,
      title,
      locationName,
      coordinates: { lat, lng },
      location: {
        type: 'Point',
        coordinates: [lng, lat]
      },
      date: tripDate,
      membersCount: members,
      description,
      budget: budgetAmount,
      imageUrl,
      tags: tags || []
    });
    
    await newTrip.save();

    await User.findByIdAndUpdate(req.user.id, { $push: { tripsCreated: newTrip._id } });
    await TravelPassport.findOneAndUpdate(
      { userId: req.user.id },
      { $inc: { totalTrips: 1, 'stats.tripsCreated': 1, totalPoints: 25 } },
      { upsert: true, returnDocument: 'after' }
    );

    clearCache('trips_');
    res.status(201).json(newTrip);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
};

// 6. POST Join request
exports.joinRequest = async (req, res) => {
  try {
    const tripId = req.params.id;
    const { message } = req.body;
    
    const trip = await Trip.findById(tripId);
    if (!trip) return res.status(404).json({ error: 'Trip not found' });
    
    if (trip.createdBy.toString() === req.user.id) {
      return res.status(400).json({ error: 'Host cannot request to join their own trip' });
    }
    
    const isPending = trip.pendingRequests.some(r => r.userId.toString() === req.user.id);
    const isAccepted = trip.acceptedMembers.some(id => id.toString() === req.user.id);
    
    if (isPending || isAccepted) {
      return res.status(400).json({ error: 'Request already exists or accepted' });
    }

    trip.pendingRequests.push({ userId: req.user.id, message });
    await trip.save();
    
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
};

// 7. POST respond to join request
exports.respondJoinRequest = async (req, res) => {
  try {
    const tripId = req.params.id;
    const { requesterId, action } = req.body;
    
    const trip = await Trip.findById(tripId);
    if (!trip) return res.status(404).json({ error: 'Trip not found' });
    
    if (trip.createdBy.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Only the host can respond to requests' });
    }
    
    trip.pendingRequests = trip.pendingRequests.filter(r => r.userId.toString() !== requesterId);
    
    if (action === 'accept') {
      trip.acceptedMembers.push(requesterId);
    }
    
    await trip.save();
    
    await Notification.findOneAndDelete({
      tripId: tripId,
      senderId: requesterId,
      type: 'join_request'
    });

    res.json({ message: `Request ${action}ed` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// 8. GET chat history
exports.getChatHistory = async (req, res) => {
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
};

// 9. POST leave trip
exports.leaveTrip = async (req, res) => {
  try {
    const tripId = req.params.id;
    const trip = await Trip.findById(tripId);
    if (!trip) return res.status(404).json({ error: 'Trip not found' });
    
    if (trip.createdBy.toString() === req.user.id) {
       return res.status(400).json({ error: 'Hosts cannot leave. You must delete the trip.' });
    }
    
    trip.acceptedMembers = trip.acceptedMembers.filter(id => id.toString() !== req.user.id);
    await trip.save();
    
    res.json({ message: 'You have left the trip.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// 10. DELETE trip
exports.deleteTrip = async (req, res) => {
  try {
    const trip = await Trip.findById(req.params.id);
    if (!trip) return res.status(404).json({ error: 'Trip not found' });
    if (!isTripParticipant(trip, req.user.id)) {
      return res.status(403).json({ error: 'Only trip participants can generate itineraries' });
    }
    
    if (trip.createdBy.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Only the host can delete this trip' });
    }
    
    await Trip.findByIdAndDelete(req.params.id);
    await Promise.all([
      Message.deleteMany({ tripId: req.params.id }),
      Expense.deleteMany({ tripId: req.params.id }),
      Itinerary.deleteMany({ tripId: req.params.id }),
      Memory.deleteMany({ tripId: req.params.id }),
      Notification.deleteMany({ tripId: req.params.id }),
      User.updateMany(
        { $or: [{ tripsCreated: req.params.id }, { savedTrips: req.params.id }] },
        { $pull: { tripsCreated: req.params.id, savedTrips: req.params.id } }
      )
    ]);
    
    clearCache('trips_');
    clearCache(`trip_${req.params.id}`);
    res.json({ message: 'Trip deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// 11. GET expenses
exports.getExpenses = async (req, res) => {
  try {
    const trip = await Trip.findById(req.params.id);
    if (!trip) return res.status(404).json({ error: 'Trip not found' });
    if (!isTripParticipant(trip, req.user.id)) {
      return res.status(403).json({ error: 'Access denied: trip participants only' });
    }

    const expenses = await Expense.find({ tripId: req.params.id })
      .populate('paidBy', 'username profilePhoto')
      .populate('splitAmong', 'username profilePhoto')
      .sort('-createdAt');
    res.json(expenses);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// 12. POST expense
exports.addExpense = async (req, res) => {
  try {
    const tripId = req.params.id;
    const { title, amount, currency, paidBy, splitAmong } = req.body;
    const trip = await Trip.findById(tripId);
    if (!trip) return res.status(404).json({ error: 'Trip not found' });
    if (!isTripParticipant(trip, req.user.id)) {
      return res.status(403).json({ error: 'Access denied: trip participants only' });
    }
    
    let finalSplitAmong = splitAmong;
    if (!finalSplitAmong || finalSplitAmong.length === 0) {
      finalSplitAmong = [trip.createdBy, ...(trip.acceptedMembers || [])];
    }

    const expense = new Expense({
      tripId,
      title,
      amount,
      currency,
      paidBy: paidBy || req.user.id,
      splitAmong: finalSplitAmong
    });

    await expense.save();
    res.status(201).json(expense);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// 13. PUT settle expense
exports.settleExpense = async (req, res) => {
  try {
    const trip = await Trip.findById(req.params.id);
    if (!trip) return res.status(404).json({ error: 'Trip not found' });
    if (!isTripParticipant(trip, req.user.id)) {
      return res.status(403).json({ error: 'Access denied: trip participants only' });
    }

    const expense = await Expense.findOneAndUpdate(
      { _id: req.params.expenseId, tripId: req.params.id },
      { settled: true },
      { new: true }
    );
    if (!expense) return res.status(404).json({ error: 'Expense not found' });
    res.json(expense);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// 14. POST save trip (wishlist)
exports.saveTrip = async (req, res) => {
  try {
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
};

// 15. POST AI Itinerary Generator
exports.generateItinerary = async (req, res) => {
  try {
    const trip = await Trip.findById(req.params.id);
    if (!trip) return res.status(404).json({ error: 'Trip not found' });
    if (!isTripParticipant(trip, req.user.id)) {
      return res.status(403).json({ error: 'Only trip participants can generate itineraries' });
    }
    
    const { days } = req.body;
    let numDays = days || 3;
    if (numDays > 14) numDays = 14;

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
};

// 16. GET Smart Budget Predictor
exports.getBudgetConfidence = async (req, res) => {
  try {
    const trip = await Trip.findById(req.params.id);
    if (!trip) return res.status(404).json({ error: 'Trip not found' });
    if (!isTripParticipant(trip, req.user.id)) {
      return res.status(403).json({ error: 'Only trip participants can generate itineraries' });
    }
    if (!trip.budget) return res.json({ confidence: 0, suggestion: 'No budget set.' });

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
};
