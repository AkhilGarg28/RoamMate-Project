const express = require('express');
const router = express.Router();
const quizController = require('../controllers/quizController');
const authMiddleware = require('../middleware/authMiddleware');

// Get quiz questions
router.get('/', authMiddleware, quizController.getQuiz);

// Submit quiz
router.post('/submit', authMiddleware, quizController.submitQuiz);

module.exports = router;
