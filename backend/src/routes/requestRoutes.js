const express = require('express');
const router = express.Router ? express.Router() : {};
const requestController = require('../controllers/requestController');
const { protect, authorize, optionalAuth } = require('../middleware/auth');

router.post ? router.post('/', protect, requestController.createRequest) : null;
router.get ? router.get('/', optionalAuth, requestController.getAllRequests) : null;
router.get ? router.get('/my-requests', protect, requestController.getMyRequests) : null;
router.get ? router.get('/:id', optionalAuth, requestController.getRequestById) : null;
router.post ? router.post('/:id/respond', protect, authorize('donor'), requestController.respondToRequest) : null;
router.put ? router.put('/:id/close', protect, requestController.closeRequest) : null;

module.exports = router;
