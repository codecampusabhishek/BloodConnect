const express = require('express');
const router = express.Router ? express.Router() : {};
const verificationController = require('../controllers/verificationController');
const { protect, authorize } = require('../middleware/auth');

router.post ? router.post('/submit', protect, verificationController.submitVerification) : null;
router.get ? router.get('/file/:fileName', protect, verificationController.getVerificationFile) : null;
router.get ? router.get('/queue', protect, authorize('admin'), verificationController.getVerificationQueue) : null;
router.put ? router.put('/:id/review', protect, authorize('admin'), verificationController.reviewVerification) : null;

module.exports = router;
