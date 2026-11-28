const { createModel } = require('../config/db');

const Conversation = createModel('Conversation', {
  participants: { type: Array, required: true }, // [userId1, userId2]
  participantDetails: { type: Array, default: [] }, // [{ id, name, role }]
  bloodRequestId: { type: String, default: null },
  lastMessage: { type: String, default: '' },
  lastMessageAt: { type: String, default: '' },
  unreadCounts: { type: Object, default: {} }
});

module.exports = Conversation;
