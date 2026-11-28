const { createModel } = require('../config/db');

const RewardTransaction = createModel('RewardTransaction', {
  userId: { type: String, required: true, ref: 'User' },
  type: { type: String, enum: ['EARNED', 'REDEEMED'], default: 'EARNED' },
  points: { type: Number, required: true },
  reason: { type: String, required: true },
  referenceId: { type: String, default: '' },
  createdAt: { type: String, required: true }
});

module.exports = RewardTransaction;
