const { createModel } = require('../config/db');

// Codes are stored only as a one-way hash and expire quickly.
const OtpChallenge = createModel('OtpChallenge', {
  userId: { type: String, required: true },
  channel: { type: String, enum: ['email'], default: 'email', required: true },
  destination: { type: String, required: true },
  codeHash: { type: String, required: true },
  expiresAt: { type: String, required: true },
  attempts: { type: Number, default: 0 },
  consumedAt: { type: String, default: null }
});

module.exports = OtpChallenge;
