const express = require('express');
const router = express.Router();
const memoryController = require('../controllers/memoryController');
const authMiddleware = require('../middleware/authMiddleware');

// Create memory
router.post('/', authMiddleware, memoryController.createMemory);

// Get trip memories
router.get('/trip/:tripId', authMiddleware, memoryController.getTripMemories);

// Like memory
router.post('/:memoryId/like', authMiddleware, memoryController.likeMemory);

// Add comment
router.post('/:memoryId/comment', authMiddleware, memoryController.addComment);

// Delete memory
router.delete('/:memoryId', authMiddleware, memoryController.deleteMemory);

module.exports = router;
