const express = require('express');
const router = express.Router();
const tripController = require('../controllers/tripController');
const authRouter = require('./auth');
const verifyToken = authRouter.verifyToken;

// GET all trips (for discovery map with geo filters)
router.get('/', tripController.getAllTrips);

// GET recommended trips
router.get('/recommended', verifyToken, tripController.getRecommendedTrips);

// GET dashboard stats for current user
router.get('/dashboard/me', verifyToken, tripController.getDashboardMe);

// GET single trip
router.get('/:id', tripController.getSingleTrip);

// POST Create new trip
router.post('/', verifyToken, tripController.createTrip);

// POST Join Request
router.post('/:id/request', verifyToken, tripController.joinRequest);

// POST Accept/Reject Join Request
router.post('/:id/respond', verifyToken, tripController.respondJoinRequest);

// GET Chat History for Trip
router.get('/:id/chat', verifyToken, tripController.getChatHistory);

// POST Leave a Trip
router.post('/:id/leave', verifyToken, tripController.leaveTrip);

// DELETE a trip
router.delete('/:id', verifyToken, tripController.deleteTrip);

// GET expenses for a trip
router.get('/:id/expenses', verifyToken, tripController.getExpenses);

// POST expense for a trip
router.post('/:id/expenses', verifyToken, tripController.addExpense);

// PUT settle expense
router.put('/:id/expenses/:expenseId/settle', verifyToken, tripController.settleExpense);

// POST save trip (wishlist)
router.post('/:id/save', verifyToken, tripController.saveTrip);

// POST AI Itinerary Generator
router.post('/:id/itinerary', verifyToken, tripController.generateItinerary);

// GET Smart Budget Predictor
router.get('/:id/budget-confidence', verifyToken, tripController.getBudgetConfidence);

module.exports = router;
