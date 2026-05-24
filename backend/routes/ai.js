const express = require('express');
const router = express.Router();
const aiController = require('../controllers/aiController');
const authRouter = require('./auth');
const verifyToken = authRouter.verifyToken;

// AI Trip Planner
router.post('/plan-trip', verifyToken, aiController.planTrip);
router.post('/save-plan', verifyToken, aiController.saveTripPlan);

// Travel Chatbot
router.post('/chat', verifyToken, aiController.chat);

// Smart Trip Matching
router.post('/match-trips', verifyToken, aiController.matchTrips);

module.exports = router;
