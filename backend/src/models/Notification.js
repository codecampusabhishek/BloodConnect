const { createModel } = require('../config/db');

const Notification = createModel('Notification', {
  userId: { type: String, required: true, ref: 'User' },
  title: { type: String, required: true },
  message: { type: String, required: true },
  type: { type: String, enum: ['EMERGENCY_SOS', 'DONATION_MATCH', 'REQUEST_ACCEPTED', 'BADGE_EARNED', 'SYSTEM'], default: 'SYSTEM' },
  data: { type: Object, default: {} },
  isRead: { type: Boolean, default: false },
  createdAt: { type: String, required: true }
});

module.exports = Notification;
