const express = require('express');
const router = express.Router ? express.Router() : {};
const chatController = require('../controllers/chatController');
const { protect } = require('../middleware/auth');

router.get ? router.get('/conversations', protect, chatController.getConversations) : null;
router.post ? router.post('/conversations', protect, chatController.getOrCreateConversation) : null;
router.get ? router.get('/messages/:conversationId', protect, chatController.getMessages) : null;
router.post ? router.post('/messages', protect, chatController.sendMessage) : null;

module.exports = router;
