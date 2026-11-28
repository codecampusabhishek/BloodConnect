const { createModel } = require('../config/db');

const Message = createModel('Message', {
  conversationId: { type: String, required: true, ref: 'Conversation' },
  senderId: { type: String, required: true, ref: 'User' },
  senderName: { type: String, required: true },
  recipientId: { type: String, required: true, ref: 'User' },
  content: { type: String, required: true },
  isRead: { type: Boolean, default: false },
  readAt: { type: String, default: null },
  createdAt: { type: String, required: true }
});

module.exports = Message;
