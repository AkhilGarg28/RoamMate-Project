const Itinerary = require('../models/Itinerary');
const Trip = require('../models/Trip');

const getUserId = (req) => req.user?.id || req.user?._id;

const toId = (value) => {
  if (!value) return '';
  return (value._id || value).toString();
};

const isTripParticipant = (trip, userId) => {
  if (!trip || !userId) return false;
  const hostId = toId(trip.createdBy || trip.host);
  const members = trip.acceptedMembers || trip.members || [];
  return hostId === userId.toString() || members.some(member => toId(member) === userId.toString());
};

const toNumber = (value, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const buildItineraryFromTrip = (trip, userId) => {
  const items = (trip.itinerary || []).flatMap(day => (
    (day.activities || []).map((activity, index) => {
      const [maybeTime, ...activityParts] = String(activity).split(':');
      const hasTimePrefix = activityParts.length > 0 && maybeTime.length <= 20;

      return {
        _id: `${trip._id}-${day.day}-${index}`,
        day: toNumber(day.day, 1),
        time: hasTimePrefix ? maybeTime.trim() : (index === 0 ? 'Morning' : index === 1 ? 'Afternoon' : 'Evening'),
        activity: (hasTimePrefix ? activityParts.join(':') : activity).replace(/\(Tip:.*?\)/, '').trim(),
        location: '',
        cost: 0,
        notes: String(activity).match(/\(Tip:\s*(.*?)\)$/)?.[1] || '',
        addedBy: { _id: userId, username: 'AI Planner', name: 'AI Planner' }
      };
    })
  ));

  return {
    _id: `embedded-${trip._id}`,
    tripId: trip._id,
    totalDays: Math.max(trip.itinerary?.length || 0, 1),
    items,
    lastUpdatedBy: null,
    updatedAt: trip.updatedAt
  };
};

// Get itinerary for a trip
exports.getItinerary = async (req, res) => {
  try {
    const { tripId } = req.params;

    const itinerary = await Itinerary.findOne({ tripId })
      .populate('items.addedBy', 'username name profilePhoto')
      .populate('lastUpdatedBy', 'username name profilePhoto')
      .lean();

    if (!itinerary) {
      const trip = await Trip.findById(tripId).lean();
      if (trip?.itinerary?.length) {
        return res.json({ success: true, data: buildItineraryFromTrip(trip, getUserId(req)) });
      }

      return res.json({ success: true, data: null });
    }

    res.json({ success: true, data: itinerary });
  } catch (error) {
    console.error('Get Itinerary Error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch itinerary' 
    });
  }
};

// Create or update itinerary
exports.createItinerary = async (req, res) => {
  try {
    const { tripId, totalDays } = req.body;
    const userId = getUserId(req);
    const parsedTotalDays = Math.max(1, Math.min(30, toNumber(totalDays, 1)));

    // Validate trip exists and user is host or member
    const trip = await Trip.findById(tripId);
    if (!trip) {
      return res.status(404).json({ 
        success: false, 
        error: 'Trip not found' 
      });
    }

    if (!isTripParticipant(trip, userId)) {
      return res.status(403).json({ 
        success: false, 
        error: 'Only trip host or members can create itinerary' 
      });
    }

    // Check if itinerary exists
    let itinerary = await Itinerary.findOne({ tripId });

    if (itinerary) {
      return res.json({ 
        success: true, 
        data: itinerary 
      });
    }

    // Create new itinerary
    itinerary = new Itinerary({
      tripId,
      totalDays: parsedTotalDays,
      items: [],
      lastUpdatedBy: userId
    });

    await itinerary.save();

    res.json({ success: true, data: itinerary });
  } catch (error) {
    console.error('Create Itinerary Error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to create itinerary' 
    });
  }
};

// Add item to itinerary
exports.addItem = async (req, res) => {
  try {
    const { tripId } = req.params;
    const { day, time, activity, location, cost, notes } = req.body;
    const userId = getUserId(req);

    // Validation
    if (!day || !time || !activity) {
      return res.status(400).json({ 
        success: false, 
        error: 'Day, time, and activity are required' 
      });
    }

    // Validate trip access
    const trip = await Trip.findById(tripId);
    if (!trip) {
      return res.status(404).json({ 
        success: false, 
        error: 'Trip not found' 
      });
    }

    if (!isTripParticipant(trip, userId)) {
      return res.status(403).json({ 
        success: false, 
        error: 'Only trip host or members can add items' 
      });
    }

    // Find itinerary
    let itinerary = await Itinerary.findOne({ tripId });

    if (!itinerary) {
      return res.status(404).json({ 
        success: false, 
        error: 'Itinerary not found. Create one first.' 
      });
    }

    // Add item
    const newItem = {
      day: toNumber(day, 1),
      time,
      activity,
      location: location || '',
      cost: toNumber(cost, 0),
      notes: notes || '',
      addedBy: userId
    };

    itinerary.items.push(newItem);
    itinerary.lastUpdatedBy = userId;
    itinerary.updatedAt = new Date();

    await itinerary.save();

    // Populate and return
    await itinerary.populate('items.addedBy', 'username name profilePhoto');

    // Emit socket event
    req.io?.to(tripId).emit('itinerary_updated', {
      tripId,
      action: 'item_added',
      item: newItem,
      updatedBy: req.user.username
    });

    res.json({ success: true, data: itinerary });
  } catch (error) {
    console.error('Add Item Error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to add item' 
    });
  }
};

// Update item in itinerary
exports.updateItem = async (req, res) => {
  try {
    const { tripId, itemId } = req.params;
    const { day, time, activity, location, cost, notes } = req.body;
    const userId = getUserId(req);

    // Validate trip access
    const trip = await Trip.findById(tripId);
    if (!trip) {
      return res.status(404).json({ 
        success: false, 
        error: 'Trip not found' 
      });
    }

    if (!isTripParticipant(trip, userId)) {
      return res.status(403).json({ 
        success: false, 
        error: 'Only trip host or members can update items' 
      });
    }

    // Find itinerary
    const itinerary = await Itinerary.findOne({ tripId });

    if (!itinerary) {
      return res.status(404).json({ 
        success: false, 
        error: 'Itinerary not found' 
      });
    }

    // Find and update item
    const item = itinerary.items.id(itemId);

    if (!item) {
      return res.status(404).json({ 
        success: false, 
        error: 'Item not found' 
      });
    }

    // Update fields
    if (day !== undefined) item.day = toNumber(day, item.day);
    if (time !== undefined) item.time = time;
    if (activity !== undefined) item.activity = activity;
    if (location !== undefined) item.location = location;
    if (cost !== undefined) item.cost = toNumber(cost, item.cost);
    if (notes !== undefined) item.notes = notes;

    itinerary.lastUpdatedBy = userId;
    itinerary.updatedAt = new Date();

    await itinerary.save();
    await itinerary.populate('items.addedBy', 'username name profilePhoto');

    // Emit socket event
    req.io?.to(tripId).emit('itinerary_updated', {
      tripId,
      action: 'item_updated',
      itemId,
      updatedBy: req.user.username
    });

    res.json({ success: true, data: itinerary });
  } catch (error) {
    console.error('Update Item Error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to update item' 
    });
  }
};

// Delete item from itinerary
exports.deleteItem = async (req, res) => {
  try {
    const { tripId, itemId } = req.params;
    const userId = getUserId(req);

    // Validate trip access
    const trip = await Trip.findById(tripId);
    if (!trip) {
      return res.status(404).json({ 
        success: false, 
        error: 'Trip not found' 
      });
    }

    if (!isTripParticipant(trip, userId)) {
      return res.status(403).json({ 
        success: false, 
        error: 'Only trip host or members can delete items' 
      });
    }

    // Find itinerary
    const itinerary = await Itinerary.findOne({ tripId });

    if (!itinerary) {
      return res.status(404).json({ 
        success: false, 
        error: 'Itinerary not found' 
      });
    }

    // Remove item
    itinerary.items.pull(itemId);
    itinerary.lastUpdatedBy = userId;
    itinerary.updatedAt = new Date();

    await itinerary.save();

    // Emit socket event
    req.io?.to(tripId).emit('itinerary_updated', {
      tripId,
      action: 'item_deleted',
      itemId,
      updatedBy: req.user.username
    });

    res.json({ success: true, data: itinerary });
  } catch (error) {
    console.error('Delete Item Error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to delete item' 
    });
  }
};

module.exports = exports;
