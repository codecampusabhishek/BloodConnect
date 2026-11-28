const express = require('express');
const router = express.Router();
const { reply, getStatus } = require('../controllers/assistantController');
const { optionalAuth } = require('../middleware/auth');
const rateLimiter = require('../middleware/rateLimiter');

// Dedicated rate limiter for AI Assistant: 45 requests per 60 seconds per IP
const assistantLimiter = rateLimiter({
  windowMs: 60 * 1000,
  max: 45,
  message: 'Too many requests to the AI Assistant. Please slow down and try again in a minute.'
});

router.get('/status', optionalAuth, getStatus);
router.post('/', assistantLimiter, optionalAuth, reply);

module.exports = router;
