const express = require('express');
const router = express.Router();
const Notification = require('../models/Notification');
const authRouter = require('./auth');
const verifyToken = authRouter.verifyToken;

// GET all notifications for current user
router.get('/', verifyToken, async (req, res) => {
  try {
    const notifications = await Notification.find({ userId: req.user.id })
      .populate('senderId', '_id username name profilePhoto')
      .populate('tripId', 'title locationName')
      .sort({ createdAt: -1 });
    res.json(notifications);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST save web push subscription
router.post('/subscribe', verifyToken, async (req, res) => {
  try {
    res.json({ success: true, message: 'Push notifications preference saved' });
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
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      { isRead: true },
      { new: true }
    );
    if (!notification) return res.status(404).json({ error: 'Notification not found' });
    res.json(notification);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE a notification (e.g. Reject Request)
router.delete('/:id', verifyToken, async (req, res) => {
  try {
    const notif = await Notification.findOne({ _id: req.params.id, userId: req.user.id });
    if (!notif) return res.status(404).json({ error: 'Notification not found' });

    if (notif.type === 'join_request' && notif.tripId && notif.senderId) {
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
    const notif = await Notification.findOne({ _id: req.params.id, userId: req.user.id });
    if (!notif) return res.status(404).json({ error: 'Not found' });
    if (!notif.tripId || !notif.senderId) {
      return res.status(400).json({ error: 'Invalid join request notification' });
    }

    const Trip = require('../models/Trip');
    const trip = await Trip.findById(notif.tripId);
    if (!trip) {
      await Notification.findByIdAndDelete(req.params.id);
      return res.status(404).json({ error: 'Trip no longer exists' });
    }

    if (trip.createdBy.toString() !== req.user.id.toString()) {
      return res.status(403).json({ error: 'Only the trip host can accept requests' });
    }

    if (!trip.acceptedMembers.some(m => m.toString() === notif.senderId.toString())) {
      trip.acceptedMembers.push(notif.senderId);
    }
    trip.pendingRequests = trip.pendingRequests.filter(r => r.userId.toString() !== notif.senderId.toString());
    await trip.save();

    const returnNotif = new Notification({
      userId: notif.senderId,
      senderId: req.user.id,
      type: 'friend_trip',
      message: 'Your join request was accepted!',
      tripId: trip._id,
    });
    await returnNotif.save();

    await Notification.findByIdAndDelete(req.params.id);

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
