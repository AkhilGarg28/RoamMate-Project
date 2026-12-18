const Emergency = require('../models/Emergency');
const Trip = require('../models/Trip');
const User = require('../models/User');
const Notification = require('../models/Notification');

// Trigger SOS
exports.triggerSOS = async (req, res) => {
  try {
    const { tripId, lat, lng, message } = req.body;
    const userId = req.user.id || req.user._id;

    // Validation
    if (!lat || !lng) {
      return res.status(400).json({ 
        success: false, 
        error: 'Location coordinates are required' 
      });
    }

    // Check if user has an active emergency
    const currentUser = await User.findById(userId).select('name username profilePhoto');
    const senderName = currentUser?.name || currentUser?.username || 'A traveler';
    const activeEmergency = await Emergency.findOne({
      userId,
      status: 'active'
    });

    if (activeEmergency) {
      return res.status(400).json({ 
        success: false, 
        error: 'You already have an active emergency alert' 
      });
    }

    // Get emergency contacts
    let emergencyContacts = [];

    if (tripId) {
      // Get trip members
      const trip = await Trip.findById(tripId).populate('createdBy acceptedMembers');
      if (trip) {
        const contactList = [
          trip.createdBy?._id || trip.createdBy,
          ...(trip.acceptedMembers || []).map(m => m._id || m)
        ].filter(Boolean);
        emergencyContacts = contactList.filter(id => id.toString() !== userId.toString());
      }
    }

    // Create emergency
    const emergency = new Emergency({
      userId,
      tripId: tripId || null,
      location: { lat, lng },
      message: message || 'Emergency! I need help!',
      emergencyContacts: emergencyContacts.map(id => ({ userId: id }))
    });

    await emergency.save();

    // Send notifications to emergency contacts
    const notificationPromises = emergencyContacts.map(contactId => {
      const notification = new Notification({
        userId: contactId,
        senderId: userId,
        type: 'emergency',
        message: `${senderName} has triggered an SOS alert!`,
        tripId: tripId || undefined,
        relatedId: emergency._id
      });
      return notification.save();
    });

    await Promise.all(notificationPromises);

    // Emit socket event to all emergency contacts
    emergencyContacts.forEach(contactId => {
      req.io.to(contactId.toString()).emit('emergency_alert', {
        emergencyId: emergency._id,
        userId,
        userName: senderName,
        location: { lat, lng },
        message: emergency.message,
        tripId
      });
    });

    // Populate user info
    await emergency.populate('userId', 'name username profilePhoto');

    res.json({ success: true, data: emergency });
  } catch (error) {
    console.error('Trigger SOS Error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to trigger SOS' 
    });
  }
};

// Get active emergencies (for trip members or user's own)
exports.getActiveEmergencies = async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const { tripId } = req.query;

    let query = { status: 'active' };

    if (tripId) {
      query.tripId = tripId;
    } else {
      // Get user's own emergencies or emergencies where user is a contact
      query.$or = [
        { userId },
        { 'emergencyContacts.userId': userId }
      ];
    }

    const emergencies = await Emergency.find(query)
      .populate('userId', 'name username profilePhoto')
      .populate('tripId', 'title locationName')
      .sort({ createdAt: -1 })
      .lean();

    res.json({ success: true, data: emergencies });
  } catch (error) {
    console.error('Get Active Emergencies Error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch emergencies' 
    });
  }
};

// Resolve emergency
exports.resolveEmergency = async (req, res) => {
  try {
    const { emergencyId } = req.params;
    const { status } = req.body;
    const userId = req.user.id || req.user._id;

    // Validation
    if (!['resolved', 'false_alarm'].includes(status)) {
      return res.status(400).json({ 
        success: false, 
        error: 'Invalid status' 
      });
    }

    const emergency = await Emergency.findById(emergencyId);

    if (!emergency) {
      return res.status(404).json({ 
        success: false, 
        error: 'Emergency not found' 
      });
    }

    // Only the user who triggered it can resolve it
    if (emergency.userId.toString() !== userId.toString()) {
      return res.status(403).json({ 
        success: false, 
        error: 'Only the user who triggered the SOS can resolve it' 
      });
    }

    if (emergency.status !== 'active') {
      return res.status(400).json({ 
        success: false, 
        error: 'Emergency is not active' 
      });
    }

    // Update emergency
    emergency.status = status;
    emergency.resolvedAt = new Date();
    emergency.resolvedBy = userId;

    await emergency.save();

    // Notify emergency contacts
    const contactIds = emergency.emergencyContacts.map(c => c.userId);
    contactIds.forEach(contactId => {
      req.io.to(contactId.toString()).emit('emergency_resolved', {
        emergencyId: emergency._id,
        status
      });
    });

    res.json({ success: true, data: emergency });
  } catch (error) {
    console.error('Resolve Emergency Error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to resolve emergency' 
    });
  }
};

// Update emergency location (for live tracking)
exports.updateLocation = async (req, res) => {
  try {
    const { emergencyId } = req.params;
    const { lat, lng } = req.body;
    const userId = req.user.id || req.user._id;

    if (!lat || !lng) {
      return res.status(400).json({ 
        success: false, 
        error: 'Location coordinates are required' 
      });
    }

    const emergency = await Emergency.findById(emergencyId);

    if (!emergency) {
      return res.status(404).json({ 
        success: false, 
        error: 'Emergency not found' 
      });
    }

    if (emergency.userId.toString() !== userId.toString()) {
      return res.status(403).json({ 
        success: false, 
        error: 'Unauthorized' 
      });
    }

    if (emergency.status !== 'active') {
      return res.status(400).json({ 
        success: false, 
        error: 'Emergency is not active' 
      });
    }

    // Update location
    emergency.location = { lat, lng };
    await emergency.save();

    // Broadcast location update
    const contactIds = emergency.emergencyContacts.map(c => c.userId);
    contactIds.forEach(contactId => {
      req.io.to(contactId.toString()).emit('emergency_location_update', {
        emergencyId: emergency._id,
        location: { lat, lng }
      });
    });

    res.json({ success: true, data: emergency });
  } catch (error) {
    console.error('Update Location Error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to update location' 
    });
  }
};

module.exports = exports;
