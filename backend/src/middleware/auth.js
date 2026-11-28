const { verifyToken } = require('../services/authService');
const { User } = require('../models');

async function authenticateBase(req, res) {
  let token;
  const authHeader = req.headers.authorization || req.headers.Authorization;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  }

  if (!token) {
    res.status(401).json({
      success: false,
      message: 'Access denied: No authentication token provided.'
    });
    return null;
  }

  const decoded = verifyToken(token);
  if (!decoded) {
    res.status(401).json({
      success: false,
      message: 'Access denied: Token is invalid or expired.'
    });
    return null;
  }

  const user = await User.findById(decoded.id || decoded._id);
  if (!user) {
    res.status(401).json({
      success: false,
      message: 'Access denied: User account not found.'
    });
    return null;
  }

  if (user.status === 'suspended') {
    res.status(403).json({
      success: false,
      message: 'Access denied: Your account has been suspended by administration.'
    });
    return null;
  }

  return { user, decoded };
}

/**
 * Full-access protection middleware.
 * Strictly requires a full access token AND emailVerified === true in the database.
 */
async function protect(req, res, next) {
  const authResult = await authenticateBase(req, res);
  if (!authResult) return;

  const { user, decoded } = authResult;

  if (decoded.tokenType === 'email_verification_pending') {
    return res.status(403).json({
      success: false,
      code: 'EMAIL_NOT_VERIFIED',
      verificationRequired: true,
      message: 'Access denied: Please verify your email address via OTP before accessing your dashboard or protected resources.'
    });
  }

  if (!user.emailVerified) {
    return res.status(403).json({
      success: false,
      code: 'EMAIL_NOT_VERIFIED',
      verificationRequired: true,
      message: 'Access denied: Email verification is required before accessing protected resources.'
    });
  }

  req.user = user;
  req.tokenType = decoded.tokenType || 'access';
  next();
}

/**
 * Verification-scope authentication middleware.
 * Allows both pending-verification tokens and full access tokens ONLY for OTP send/verify and /auth/me.
 */
async function protectPendingOrVerified(req, res, next) {
  const authResult = await authenticateBase(req, res);
  if (!authResult) return;

  req.user = authResult.user;
  req.tokenType = authResult.decoded.tokenType || 'access';
  next();
}

/**
 * Optional authentication middleware.
 * Attaches req.user if a valid token is provided, but does not block requests if unauthenticated.
 */
async function optionalAuth(req, res, next) {
  try {
    let token;
    const authHeader = req.headers.authorization || req.headers.Authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    }
    if (token) {
      const decoded = verifyToken(token);
      if (decoded && (decoded.id || decoded._id)) {
        const user = await User.findById(decoded.id || decoded._id);
        if (user && user.status !== 'suspended') {
          req.user = user;
          req.tokenType = decoded.tokenType || 'access';
        }
      }
    }
  } catch (err) {
    // Non-blocking: unauthenticated guest
  }
  next();
}

function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.'
      });
    }

    if (!req.user.emailVerified) {
      return res.status(403).json({
        success: false,
        code: 'EMAIL_NOT_VERIFIED',
        verificationRequired: true,
        message: 'Access denied: Email verification is required.'
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Forbidden: User role '${req.user.role}' is not authorized to access this resource.`
      });
    }
    next();
  };
}

module.exports = {
  protect,
  protectPendingOrVerified,
  authorize,
  optionalAuth
};
