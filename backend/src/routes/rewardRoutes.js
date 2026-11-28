const express = require('express');
const router = express.Router ? express.Router() : {};
const rewardController = require('../controllers/rewardController');
const { protect } = require('../middleware/auth');

router.get ? router.get('/leaderboard', rewardController.getLeaderboard) : null;
router.get ? router.get('/me', protect, rewardController.getMyRewards) : null;

module.exports = router;
