const { createModel } = require('../config/db');

const VerificationRecord = createModel('VerificationRecord', {
  entityType: { type: String, enum: ['DONOR', 'HOSPITAL'], required: true },
  entityId: { type: String, required: true },
  entityName: { type: String, required: true },
  requestedBy: { type: String, required: true },
  documentUrl: { type: String, default: '' },
  documentFileName: { type: String, default: '' },
  fileData: { type: String, default: '' },
  documentType: { type: String, default: 'Medical License / Donor ID' },
  status: { type: String, enum: ['PENDING', 'APPROVED', 'REJECTED'], default: 'PENDING' },
  reviewedBy: { type: String, default: null },
  reviewNotes: { type: String, default: '' },
  reviewedAt: { type: String, default: null },
  createdAt: { type: String, required: true }
});

module.exports = VerificationRecord;
