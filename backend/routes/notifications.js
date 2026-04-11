const express = require('express');
const router = express.Router();
const Notification = require('../models/Notification');
const authRouter = require('./auth');
const verifyToken = authRouter.verifyToken;

// GET all notifications for current user
router.get('/', verifyToken, async (req, res) => {
  try {
    const notifications = await Notification.find({ userId: req.user.id })
      .populate('senderId', '_id username name photoUrl')
      .populate('tripId', 'title locationName')
      .sort({ createdAt: -1 });
    res.json(notifications);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST mark all as read
router.post('/mark-all-read', verifyToken, async (req, res) => {
  try {
    await Notification.updateMany(
      { userId: req.user.id, isRead: false },
      { $set: { isRead: true } }
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST mark as read
router.post('/:id/read', verifyToken, async (req, res) => {
  try {
    const notification = await Notification.findByIdAndUpdate(
      req.params.id, 
      { isRead: true }, 
      { new: true }
    );
    res.json(notification);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE a notification (e.g. Reject Request)
router.delete('/:id', verifyToken, async (req, res) => {
  try {
    const notif = await Notification.findById(req.params.id);
    if (notif && notif.type === 'join_request' && notif.tripId) {
      const Trip = require('../models/Trip');
      const trip = await Trip.findById(notif.tripId);
      if (trip) {
        trip.pendingRequests = trip.pendingRequests.filter(r => r.userId.toString() !== notif.senderId.toString());
        await trip.save();
      }
    }
    await Notification.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ACTION: Accept Join Request
router.post('/:id/accept', verifyToken, async (req, res) => {
   try {
     const notif = await Notification.findById(req.params.id);
     if (!notif) return res.status(404).json({ error: 'Not found' });
     
     const Trip = require('../models/Trip');
     const trip = await Trip.findById(notif.tripId);
     
     if (trip && !trip.acceptedMembers.includes(notif.senderId)) {
        trip.acceptedMembers.push(notif.senderId);
        trip.pendingRequests = trip.pendingRequests.filter(r => r.userId.toString() !== notif.senderId.toString());
        await trip.save();
     }
     
     // After accepting, we might generate a notification back to the sender
     const returnNotif = new Notification({
        userId: notif.senderId,
        senderId: req.user.id,
        type: 'friend_trip',
        message: 'Your join request was accepted!',
        tripId: trip._id,
     });
     await returnNotif.save();
     
     // Remove original request (or keep it and mark as accepted)
     await Notification.findByIdAndDelete(req.params.id);
     
     res.json({ success: true });
   } catch (err) {
     res.status(500).json({ error: err.message });
   }
});

module.exports = router;
