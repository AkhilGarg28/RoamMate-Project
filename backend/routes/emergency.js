const express = require('express');
const router = express.Router();
const emergencyController = require('../controllers/emergencyController');
const authMiddleware = require('../middleware/authMiddleware');

// Trigger SOS
router.post('/trigger', authMiddleware, emergencyController.triggerSOS);

// Get active emergencies
router.get('/active', authMiddleware, emergencyController.getActiveEmergencies);

// Resolve emergency
router.post('/:emergencyId/resolve', authMiddleware, emergencyController.resolveEmergency);

// Update emergency location
router.put('/:emergencyId/location', authMiddleware, emergencyController.updateLocation);

module.exports = router;
