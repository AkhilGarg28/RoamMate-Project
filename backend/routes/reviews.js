const express = require('express');
const router = express.Router();
const reviewController = require('../controllers/reviewController');
const authRouter = require('./auth');
const verifyToken = authRouter.verifyToken;

// Submit a review
router.post('/', verifyToken, reviewController.submitReview);

// Get reviews for a user
router.get('/user/:userId', reviewController.getUserReviews);

module.exports = router;
