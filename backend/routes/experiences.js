const express = require('express');
const router = express.Router();
const experienceController = require('../controllers/experienceController');
const authMiddleware = require('../middleware/authMiddleware');
const checkProStatus = require('../middleware/proMiddleware');

// Create experience (Pro only)
router.post('/', authMiddleware, checkProStatus, experienceController.createExperience);

// Get all experiences
router.get('/', authMiddleware, experienceController.getExperiences);

// Get single experience
router.get('/:experienceId', authMiddleware, experienceController.getExperience);

// Update experience
router.put('/:experienceId', authMiddleware, experienceController.updateExperience);

// Delete experience
router.delete('/:experienceId', authMiddleware, experienceController.deleteExperience);

// Book experience
router.post('/:experienceId/book', authMiddleware, experienceController.bookExperience);

// Get user's bookings
router.get('/bookings/my', authMiddleware, experienceController.getMyBookings);

// Cancel booking
router.post('/bookings/:bookingId/cancel', authMiddleware, experienceController.cancelBooking);

module.exports = router;
