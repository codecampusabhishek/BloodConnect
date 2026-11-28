const express = require('express');
const router = express.Router ? express.Router() : {};
const emergencyController = require('../controllers/emergencyController');
const { protect, optionalAuth } = require('../middleware/auth');

router.post ? router.post('/broadcast', protect, emergencyController.broadcastEmergency) : null;
router.get ? router.get('/active', optionalAuth, emergencyController.getActiveSOS) : null;

module.exports = router;
