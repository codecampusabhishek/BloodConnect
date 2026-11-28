const { createModel } = require('../config/db');

const Newsletter = createModel('Newsletter', {
  email: { type: String, required: true, unique: true },
  subscribedAt: { type: String }
});

module.exports = Newsletter;
