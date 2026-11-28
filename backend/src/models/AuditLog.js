const { createModel } = require('../config/db');

const AuditLog = createModel('AuditLog', {
  action: { type: String, required: true },
  performedBy: { type: String, required: true },
  performedByName: { type: String, default: 'System' },
  targetEntity: { type: String, required: true },
  entityId: { type: String, default: '' },
  ipAddress: { type: String, default: '127.0.0.1' },
  details: { type: Object, default: {} },
  timestamp: { type: String, required: true }
});

module.exports = AuditLog;
