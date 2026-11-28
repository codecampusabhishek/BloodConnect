const { createModel } = require('../config/db');

const Campaign = createModel('Campaign', {
  title: { type: String, required: true },
  slug: { type: String, required: true },
  description: { type: String, required: true },
  bannerImage: { type: String, default: '' },
  organizer: { type: String, default: 'BloodConnect International' },
  locationName: { type: String, required: true },
  address: { type: String, required: true },
  city: { type: String, default: 'New York' },
  location: {
    type: { type: String, default: 'Point' },
    coordinates: [Number]
  },
  startDate: { type: String, required: true },
  endDate: { type: String, required: true },
  targetUnits: { type: Number, default: 200 },
  collectedUnits: { type: Number, default: 0 },
  status: { type: String, enum: ['Upcoming', 'Active', 'Completed'], default: 'Active' },
  createdBy: { type: String, default: 'admin' }
});

module.exports = Campaign;
