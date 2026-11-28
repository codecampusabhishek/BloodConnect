const express = require('express');
const router = express.Router ? express.Router() : {};
const donorController = require('../controllers/donorController');
const { protect, authorize } = require('../middleware/auth');

router.get ? router.get('/search', donorController.findDonors) : null;
router.get ? router.get('/history', protect, authorize('donor'), donorController.getDonorHistory) : null;
router.put ? router.put('/profile', protect, authorize('donor'), donorController.updateDonorProfile) : null;
router.post ? router.post('/availability', protect, authorize('donor'), donorController.toggleAvailability) : null;
router.get ? router.get('/:id', donorController.getDonorById) : null;

module.exports = router;
