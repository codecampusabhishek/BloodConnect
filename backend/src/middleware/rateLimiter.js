const requestCounts = new Map(); // ip -> { count, resetTime }
const MAX_TRACKED_IPS = 10000;

function cleanupExpired(now) {
  for (const [key, entry] of requestCounts.entries()) {
    if (now > entry.resetTime) {
      requestCounts.delete(key);
    }
  }
}

function rateLimiter({ windowMs = 60 * 1000, max = 60, message = 'Too many requests, please try again later.' } = {}) {
  return (req, res, next) => {
    const ip = req.ip || req.connection?.remoteAddress || '127.0.0.1';
    const now = Date.now();

    if (requestCounts.size > MAX_TRACKED_IPS) {
      cleanupExpired(now);
    }

    let record = requestCounts.get(ip);

    if (!record || now > record.resetTime) {
      record = { count: 1, resetTime: now + windowMs };
      requestCounts.set(ip, record);
      return next();
    }

    record.count++;
    if (record.count > max) {
      return res.status(429).json({
        success: false,
        message
      });
    }
    next();
  };
}

module.exports = rateLimiter;
