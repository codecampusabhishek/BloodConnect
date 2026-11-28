const { createModel } = require('../config/db');

const User = createModel('User', {
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['donor', 'recipient', 'hospital_staff', 'admin'], default: 'donor' },
  phone: { type: String, default: '' },
  city: { type: String, default: 'Mathura' },
  location: {
    type: { type: String, default: 'Point' },
    coordinates: [Number] // [longitude, latitude]
  },
  isVerified: { type: Boolean, default: false },
  emailVerified: { type: Boolean, default: false },
  status: { type: String, enum: ['active', 'suspended', 'pending'], default: 'active' },
  avatar: { type: String, default: '' },
  notificationPreferences: {
    email: { type: Boolean, default: true },
    emergencySOS: { type: Boolean, default: true }
  }
});

module.exports = User;
