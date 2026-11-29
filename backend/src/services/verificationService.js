const crypto = require('crypto');
const { OtpChallenge } = require('../models');

// E.164 international format regex (+ followed by 7-15 digits, e.g. +919876543210 or +14155552671)
const E164_REGEX = /^\+[1-9]\d{7,14}$/;
const OTP_CODE_REGEX = /^\d{6}$/;

// In-memory resend window tracker to prevent unlimited OTP resend abuse
const resendWindowTracker = new Map(); // userId -> { count, windowStart }
const RESEND_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

function getOtpTtlMs() {
  return Number(process.env.OTP_TTL_MS || 5 * 60 * 1000); // default 5 minutes
}

function getResendCooldownMs() {
  return Number(process.env.OTP_RESEND_COOLDOWN_MS !== undefined ? process.env.OTP_RESEND_COOLDOWN_MS : 60 * 1000); // default 60 seconds
}

function getMaxResendsPerWindow() {
  return Number(process.env.OTP_MAX_RESENDS_PER_WINDOW || 5);
}

function getMaxAttempts() {
  return Number(process.env.OTP_MAX_ATTEMPTS || 5);
}

function isProduction() {
  return String(process.env.NODE_ENV || '').trim().toLowerCase() === 'production';
}

function validatePhone(phone) {
  if (!phone || typeof phone !== 'string') return false;
  return E164_REGEX.test(phone.trim());
}

function validateOtpCode(code) {
  if (code === null || code === undefined) return false;
  return OTP_CODE_REGEX.test(String(code).trim());
}

const hash = (value) => crypto.createHash('sha256').update(String(value).trim()).digest('hex');

const safeEqual = (leftHex, rightHex) => {
  if (!leftHex || !rightHex) return false;
  const a = Buffer.from(leftHex, 'utf8');
  const b = Buffer.from(rightHex, 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};

function makeCode() {
  return crypto.randomInt(100000, 1000000).toString();
}

/**
 * Creates a new single-use cryptographic OTP challenge for email verification.
 * Enforces resend cooldown, max resends per window, and invalidates previous active challenges.
 */
async function createChallenge({ userId, channel = 'email', destination, purpose = 'email_verification', ttlMs = null }) {
  if (!userId || !channel || !destination) {
    const err = new Error('User ID, channel, and destination are required.');
    err.statusCode = 400;
    throw err;
  }

  if (channel !== 'email') {
    const err = new Error('Only email OTP verification is supported.');
    err.statusCode = 400;
    throw err;
  }

  const cooldownMs = getResendCooldownMs();
  const effectiveTtlMs = ttlMs !== null && ttlMs !== undefined ? Number(ttlMs) : getOtpTtlMs();

  // Check resend cooldown against active challenge for this purpose
  const activeChallenges = await OtpChallenge.find({ userId, channel, purpose, consumedAt: null });
  if (activeChallenges && activeChallenges.length > 0 && cooldownMs > 0) {
    const latest = activeChallenges.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0];
    const elapsed = Date.now() - new Date(latest.createdAt).getTime();
    if (elapsed < cooldownMs) {
      const waitSeconds = Math.ceil((cooldownMs - elapsed) / 1000);
      const err = new Error(`Please wait ${waitSeconds} seconds before requesting a new verification code.`);
      err.statusCode = 429;
      err.waitSeconds = waitSeconds;
      throw err;
    }
  }

  // Enforce max resend cap per 15-minute window
  const maxResends = getMaxResendsPerWindow();
  const key = `${userId}:${purpose}`;
  const now = Date.now();
  let tracker = resendWindowTracker.get(key);
  if (!tracker || now - tracker.windowStart > RESEND_WINDOW_MS) {
    tracker = { count: 1, windowStart: now };
  } else {
    tracker.count += 1;
  }

  if (maxResends > 0 && tracker.count > maxResends) {
    const err = new Error('Too many OTP requests. Please wait 15 minutes before requesting another verification code.');
    err.statusCode = 429;
    throw err;
  }
  resendWindowTracker.set(key, tracker);

  // Invalidate previous active unconsumed challenges for this user, channel, and purpose
  await OtpChallenge.deleteMany({ userId, channel, purpose, consumedAt: null });

  const code = makeCode();

  const challenge = await OtpChallenge.create({
    userId,
    channel,
    destination: String(destination).trim(),
    purpose,
    codeHash: hash(code),
    expiresAt: new Date(Date.now() + effectiveTtlMs).toISOString(),
    attempts: 0,
    consumedAt: null
  });

  return { code, challenge };
}

/**
 * Verifies an email OTP code against its stored hash.
 * Enforces input validation, rate limiting, expiration, and single-use consumption.
 */
async function verifyChallenge({ userId, channel = 'email', code, purpose = 'email_verification', destination = null }) {
  if (channel !== 'email') {
    const err = new Error('Only email OTP verification is supported.');
    err.statusCode = 400;
    throw err;
  }

  const cleanCode = String(code || '').trim();
  if (!cleanCode) {
    const err = new Error('Please provide the 6-digit verification code.');
    err.statusCode = 400;
    throw err;
  }

  if (!validateOtpCode(cleanCode)) {
    const err = new Error('Invalid verification code format. Please enter a 6-digit numeric code.');
    err.statusCode = 400;
    throw err;
  }

  const maxAttempts = getMaxAttempts();
  const activeChallenges = await OtpChallenge.find({ userId, channel, purpose, consumedAt: null });
  const challenge = activeChallenges.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0];

  if (!challenge) {
    // Check if code was already consumed (replay attack prevention)
    const consumed = await OtpChallenge.findOne({ userId, channel, purpose, consumedAt: { $ne: null } });
    if (consumed) {
      const err = new Error('This verification code has already been used or invalidated. Please request a new one.');
      err.statusCode = 400;
      throw err;
    }
    const err = new Error('No active verification code found. Please request a new code.');
    err.statusCode = 400;
    throw err;
  }

  if (destination && challenge.destination !== String(destination).trim()) {
    const err = new Error('The email address does not match the active verification challenge. Please request a new code.');
    err.statusCode = 400;
    throw err;
  }

  if (new Date(challenge.expiresAt) <= new Date()) {
    challenge.consumedAt = new Date().toISOString();
    await challenge.save();
    const err = new Error('This verification code has expired. Please request a new one.');
    err.statusCode = 400;
    throw err;
  }

  if (challenge.attempts >= maxAttempts) {
    // Invalidate consumed challenge after max attempts
    challenge.consumedAt = new Date().toISOString();
    await challenge.save();
    const err = new Error('Too many invalid attempts. This verification code has been invalidated. Please request a new code.');
    err.statusCode = 429;
    throw err;
  }

  challenge.attempts += 1;

  if (!safeEqual(hash(cleanCode), challenge.codeHash)) {
    const remaining = maxAttempts - challenge.attempts;
    if (remaining <= 0) {
      challenge.consumedAt = new Date().toISOString();
    }
    await challenge.save();
    const err = new Error(
      remaining > 0
        ? `Invalid verification code. ${remaining} attempts remaining.`
        : 'Too many invalid attempts. This code is now invalidated. Please request a new code.'
    );
    err.statusCode = remaining > 0 ? 400 : 429;
    throw err;
  }

  // Code matches: consume and save
  challenge.consumedAt = new Date().toISOString();
  await challenge.save();
  resendWindowTracker.delete(`${userId}:${purpose}`);
  return challenge;
}

let cachedTransport = null;
let cachedTransportKey = '';

function getMailTransport() {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_SECURE } = process.env;
  const port = Number(SMTP_PORT || 587);
  const secure = SMTP_SECURE === 'true' || port === 465;
  const configKey = `${SMTP_HOST}|${port}|${secure}|${SMTP_USER}|${SMTP_PASS}`;

  if (cachedTransport && cachedTransportKey === configKey) {
    return cachedTransport;
  }

  const nodemailer = require('nodemailer');
  cachedTransport = nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure,
    pool: true,
    maxConnections: 5,
    maxMessages: 100,
    family: 4, // Force IPv4 to avoid slow IPv6 DNS/handshake stalls on cloud hosts
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
    auth: { user: SMTP_USER, pass: SMTP_PASS }
  });
  cachedTransportKey = configKey;
  return cachedTransport;
}

/**
 * Sends real email verification code via pooled Nodemailer SMTP
 */
async function sendEmailOtp(destination, code) {
  const { SMTP_HOST, SMTP_USER, SMTP_PASS, SMTP_FROM } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS || !SMTP_FROM) {
    const err = new Error('Email delivery is not configured. Please set SMTP_HOST, SMTP_USER, SMTP_PASS, and SMTP_FROM on the server.');
    err.statusCode = 503;
    throw err;
  }

  const otpTtlMs = getOtpTtlMs();
  const transport = getMailTransport();

  try {
    await transport.sendMail({
      from: SMTP_FROM,
      to: destination,
      subject: 'BloodConnect — Your Email Verification Code',
      text: `Your BloodConnect email verification code is: ${code}\n\nThis code will expire in ${Math.round(otpTtlMs / 60000)} minutes. For security reasons, do not share this code with anyone.\n\nBloodConnect Team`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 12px;">
          <h2 style="color: #881337; margin-bottom: 12px;">BloodConnect Verification</h2>
          <p style="color: #374151; font-size: 14px;">Your single-use email verification code is:</p>
          <div style="font-size: 32px; font-weight: bold; letter-spacing: 6px; color: #881337; padding: 16px; background-color: #fef2f2; border-radius: 8px; text-align: center; margin: 16px 0;">
            ${code}
          </div>
          <p style="color: #6b7280; font-size: 12px;">This code expires in ${Math.round(otpTtlMs / 60000)} minutes. If you did not register with BloodConnect, please ignore this email.</p>
        </div>
      `
    });
  } catch (err) {
    const sendErr = new Error(`Email delivery failed: ${err.message}`);
    sendErr.statusCode = 502;
    throw sendErr;
  }
}

module.exports = {
  createChallenge,
  verifyChallenge,
  sendEmailOtp,
  validatePhone,
  validateOtpCode,
  getOtpTtlMs,
  getResendCooldownMs,
  isProduction
};
