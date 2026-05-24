const express = require('express');
const router = express.Router();
const itineraryController = require('../controllers/itineraryController');
const authRouter = require('./auth');
const verifyToken = authRouter.verifyToken;

// Get itinerary for a trip
router.get('/:tripId', verifyToken, itineraryController.getItinerary);

// Create itinerary
router.post('/', verifyToken, itineraryController.createItinerary);

// Add item to itinerary
router.post('/:tripId/items', verifyToken, itineraryController.addItem);

// Update item
router.put('/:tripId/items/:itemId', verifyToken, itineraryController.updateItem);

// Delete item
router.delete('/:tripId/items/:itemId', verifyToken, itineraryController.deleteItem);

module.exports = router;
