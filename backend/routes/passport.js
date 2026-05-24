const express = require('express');
const router = express.Router();
const passportController = require('../controllers/passportController');
const authMiddleware = require('../middleware/authMiddleware');

// Get user's passport
router.get('/my', authMiddleware, passportController.getPassport);
router.get('/:userId', authMiddleware, passportController.getPassport);

// Add country
router.post('/country', authMiddleware, passportController.addCountry);

// Add city
router.post('/city', authMiddleware, passportController.addCity);

// Get leaderboard
router.get('/leaderboard/top', authMiddleware, passportController.getLeaderboard);

// Get available achievements
router.get('/achievements/available', authMiddleware, passportController.getAvailableAchievements);

module.exports = router;
