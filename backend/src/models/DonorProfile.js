const { createModel } = require('../config/db');

const DonorProfile = createModel('DonorProfile', {
  userId: { type: String, required: true, ref: 'User' },
  name: { type: String, required: true },
  bloodGroup: { type: String, required: true, enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] },
  isAvailable: { type: Boolean, default: true },
  lastDonationDate: { type: String, default: null },
  nextEligibleDate: { type: String, default: null },
  totalDonations: { type: Number, default: 0 },
  rewardPoints: { type: Number, default: 0 },
  badges: { type: Array, default: [] },
  medicalClearance: {
    hemoglobin: { type: Number, default: 14.5 },
    weightKg: { type: Number, default: 72 },
    noRecentTattoos: { type: Boolean, default: true },
    noChronicIllness: { type: Boolean, default: true }
  },
  city: { type: String, default: 'New York' },
  addressApprox: { type: String, default: 'Manhattan Medical District' },
  location: {
    type: { type: String, default: 'Point' },
    coordinates: [Number] // [lng, lat]
  },
  responseRate: { type: Number, default: 0.95 },
  isVerified: { type: Boolean, default: true }
});

module.exports = DonorProfile;
