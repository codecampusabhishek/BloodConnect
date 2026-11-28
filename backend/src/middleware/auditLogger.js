const { AuditLog } = require('../models');

function auditLogger(actionName, entityType) {
  return async (req, res, next) => {
    // Run after response finishes or in middleware
    const originalJson = res.json.bind(res);
    res.json = function(data) {
      if (res.statusCode >= 200 && res.statusCode < 300 && req.user) {
        AuditLog.create({
          action: actionName,
          performedBy: req.user._id || req.user.id,
          performedByName: req.user.name || 'User',
          targetEntity: entityType,
          entityId: req.params.id || (data && data.data && (data.data._id || data.data.id)) || '',
          ipAddress: req.ip || '127.0.0.1',
          details: { method: req.method, path: req.url },
          timestamp: new Date().toISOString()
        }).catch(e => console.warn('[AuditLog Error]', e.message));
      }
      return originalJson(data);
    };
    next();
  };
}

module.exports = auditLogger;
