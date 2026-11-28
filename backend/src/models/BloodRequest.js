const { createModel } = require('../config/db');

const BloodRequest = createModel('BloodRequest', {
  requesterId: { type: String, required: true, ref: 'User' },
  requesterName: { type: String, required: true },
  patientName: { type: String, required: true },
  bloodGroup: { type: String, required: true, enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] },
  unitsNeeded: { type: Number, required: true, default: 1 },
  unitsFulfilled: { type: Number, default: 0 },
  hospitalName: { type: String, required: true },
  hospitalAddress: { type: String, default: '' },
  city: { type: String, default: 'New York' },
  location: {
    type: { type: String, default: 'Point' },
    coordinates: [Number]
  },
  urgencyLevel: { type: String, enum: ['Normal', 'Urgent', 'Critical'], default: 'Urgent' },
  requiredBy: { type: String, required: true },
  status: { type: String, enum: ['Pending', 'Matching', 'Donor_Contacted', 'Accepted', 'Fulfilled', 'Cancelled'], default: 'Pending' },
  isEmergencySOS: { type: Boolean, default: false },
  notes: { type: String, default: '' },
  donorResponses: { type: Array, default: [] }, // [{ donorId, donorName, bloodGroup, etaMinutes, status, respondedAt }]
  matchedDonors: { type: Array, default: [] }
});

module.exports = BloodRequest;
