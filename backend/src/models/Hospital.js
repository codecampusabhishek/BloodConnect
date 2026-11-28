const { createModel } = require('../config/db');

const Hospital = createModel('Hospital', {
  name: { type: String, required: true },
  licenseNumber: { type: String, required: true },
  address: { type: String, required: true },
  city: { type: String, default: 'New York' },
  contactPhone: { type: String, required: true },
  email: { type: String, required: true },
  location: {
    type: { type: String, default: 'Point' },
    coordinates: [Number]
  },
  isVerified: { type: Boolean, default: true },
  operatingHours: { type: String, default: '24/7 Trauma Service' },
  emergencyContact: { type: String, default: '+1 (800) 555-0199' },
  totalUnitsInReserve: { type: Number, default: 140 }
});

module.exports = Hospital;
