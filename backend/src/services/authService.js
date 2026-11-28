const crypto = require('crypto');
const bcrypt = require('bcryptjs');

const JWT_SECRET = process.env.JWT_SECRET || (
  process.env.NODE_ENV === 'production'
    ? (() => { throw new Error('JWT_SECRET environment variable must be set in production.'); })()
    : 'bloodconnect_dev_only_jwt_secret_2026'
);
const TOKEN_EXPIRY_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const PENDING_TOKEN_EXPIRY_MS = 30 * 60 * 1000; // 30 minutes for OTP verification only

// Secure password hashing with bcrypt (10 rounds)
function hashPassword(password) {
  if (!password || typeof password !== 'string') {
    throw new Error('Password must be a non-empty string.');
  }
  return bcrypt.hashSync(password, 10);
}

// Backward-compatible verification supporting bcrypt and legacy PBKDF2
function verifyPassword(password, stored) {
  if (!password || !stored) return false;

  // Modern bcrypt hash check ($2a$, $2b$, $2y$)
  if (/^\$2[aby]\$/.test(stored)) {
    try {
      return bcrypt.compareSync(password, stored);
    } catch {
      return false;
    }
  }

  // Legacy PBKDF2 salt:hash format compatibility
  const parts = stored.split(':');
  if (parts.length === 2) {
    const [salt, originalHash] = parts;
    const hash = crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex');
    return hash === originalHash;
  }

  return false;
}

function signJwt(payload, expiresInMs = TOKEN_EXPIRY_MS) {
  const header = { alg: 'HS256', typ: 'JWT' };
  const now = Date.now();
  const data = { ...payload, exp: now + expiresInMs, iat: now };

  const b64Header = Buffer.from(JSON.stringify(header)).toString('base64url');
  const b64Payload = Buffer.from(JSON.stringify(data)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${b64Header}.${b64Payload}`)
    .digest('base64url');

  return `${b64Header}.${b64Payload}.${signature}`;
}

// Full-access JWT generation (only issued after emailVerified === true)
function generateToken(payload) {
  return signJwt({ ...payload, tokenType: 'access' }, TOKEN_EXPIRY_MS);
}

// Limited verification-pending JWT (only permits OTP send/confirm and /auth/me)
function generatePendingVerificationToken(payload) {
  return signJwt({ ...payload, tokenType: 'email_verification_pending' }, PENDING_TOKEN_EXPIRY_MS);
}

// Timing-safe JWT validation preventing signature forgery and expired tokens
function verifyToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const [b64Header, b64Payload, signature] = parts;
  const expectedSig = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${b64Header}.${b64Payload}`)
    .digest('base64url');

  if (signature.length !== expectedSig.length) return null;
  try {
    if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSig))) return null;
  } catch {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(b64Payload, 'base64url').toString('utf8'));
    if (payload.exp && Date.now() > payload.exp) return null;
    return payload;
  } catch (err) {
    return null;
  }
}

module.exports = {
  hashPassword,
  verifyPassword,
  generateToken,
  generatePendingVerificationToken,
  verifyToken
};
