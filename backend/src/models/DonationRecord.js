const { createModel } = require('../config/db');

const DonationRecord = createModel('DonationRecord', {
  donorId: { type: String, required: true, ref: 'User' },
  donorName: { type: String, required: true },
  recipientId: { type: String, default: null, ref: 'User' },
  bloodRequestId: { type: String, default: null, ref: 'BloodRequest' },
  hospitalId: { type: String, default: null, ref: 'Hospital' },
  hospitalName: { type: String, default: 'Metropolitan Blood Center' },
  unitsDonated: { type: Number, default: 1 },
  donationDate: { type: String, required: true },
  bloodGroup: { type: String, required: true },
  componentType: { type: String, default: 'Whole Blood' },
  verificationStatus: { type: String, enum: ['Pending', 'Verified', 'Rejected'], default: 'Verified' },
  certificateNumber: { type: String, default: '' },
  rewardPointsEarned: { type: Number, default: 100 }
});

module.exports = DonationRecord;
