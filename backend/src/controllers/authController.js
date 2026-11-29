const { User, DonorProfile, Hospital, OtpChallenge, Notification, AuditLog, VerificationRecord } = require('../models');
const {
  hashPassword,
  verifyPassword,
  generateToken,
  generatePendingVerificationToken
} = require('../services/authService');
const {
  createChallenge,
  verifyChallenge,
  sendEmailOtp,
  validatePhone,
  getOtpTtlMs,
  getResendCooldownMs
} = require('../services/verificationService');
const { stripFileData } = require('./verificationController');

const publicUser = (user) => {
  return {
    id: user._id || user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    city: user.city,
    phone: user.phone || '',
    isVerified: Boolean(user.isVerified),
    emailVerified: Boolean(user.emailVerified),
    status: user.status || 'active'
  };
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALLOWED_REGISTRATION_ROLES = ['donor', 'recipient'];

const MATHURA_COORDS_BY_AREA = {
  'govardhan chauraha': [77.6512, 27.4841],
  'vrindavan': [77.6720, 27.5720],
  'barsana': [77.3765, 27.6494],
  'govardhan': [77.4651, 27.4998],
  'krishna nagar': [77.6660, 27.4965],
  'dampier nagar': [77.6805, 27.4920],
  'holi gate': [77.6737, 27.4924],
  'refinery nagar': [77.6975, 27.4190],
  'gokul': [77.7204, 27.4388],
  'chhata': [77.5042, 27.7219],
  'kosikalan': [77.4368, 27.7975],
  'raya': [77.7885, 27.5568],
  'baldeo': [77.8190, 27.4110],
  'chaumuha': [77.5740, 27.6410],
  'mathura': [77.6737, 27.4924]
};

function resolveDefaultCoords(cityName) {
  const normalized = String(cityName || '').trim().toLowerCase();
  for (const [key, coords] of Object.entries(MATHURA_COORDS_BY_AREA)) {
    if (normalized.includes(key)) return coords;
  }
  return [77.6737, 27.4924];
}

exports.register = async (req, res, next) => {
  try {
    let { name, email, password, role = 'donor', phone, city = 'Mathura', bloodGroup, coordinates } = req.body;

    // Reject administrator role self-assignment
    if (role === 'admin' || (typeof role === 'string' && role.toLowerCase() === 'admin')) {
      return res.status(403).json({
        success: false,
        message: 'Self-assignment of administrator privileges through registration is not allowed.'
      });
    }

    if (!ALLOWED_REGISTRATION_ROLES.includes(role)) {
      return res.status(400).json({
        success: false,
        message: `Invalid role specified. Allowed roles: ${ALLOWED_REGISTRATION_ROLES.join(', ')}.`
      });
    }

    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      return res.status(400).json({ success: false, message: 'Please provide a valid full name (at least 2 characters).' });
    }

    if (!email || typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
      return res.status(400).json({ success: false, message: 'Please provide a valid email address.' });
    }

    if (!password || typeof password !== 'string' || password.length < 8) {
      return res.status(400).json({ success: false, message: 'Password must be at least 8 characters long.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone ? String(phone).trim() : '';

    if (cleanPhone && !validatePhone(cleanPhone)) {
      return res.status(400).json({
        success: false,
        message: 'Phone number must be in international E.164 format (e.g., +919876543210 or +14155552671).'
      });
    }

    // Check duplicate registrations
    const existingUser = await User.findOne({ email: cleanEmail });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'An account with this email already exists.' });
    }

    const coords = Array.isArray(coordinates) && coordinates.length === 2
      ? coordinates
      : resolveDefaultCoords(city);

    const hashedPassword = hashPassword(password);
    const user = await User.create({
      name: name.trim(),
      email: cleanEmail,
      password: hashedPassword,
      role,
      phone: cleanPhone,
      city: city ? String(city).trim() : 'Mathura',
      location: { type: 'Point', coordinates: coords },
      isVerified: false,
      emailVerified: false,
      status: 'active'
    });

    let donorProfile = null;
    if (role === 'donor') {
      donorProfile = await DonorProfile.create({
        userId: user._id || user.id,
        name: user.name,
        bloodGroup: bloodGroup || 'O+',
        isAvailable: true,
        city: user.city,
        addressApprox: `${user.city} Metro Area`,
        location: { type: 'Point', coordinates: coords },
        rewardPoints: 100,
        badges: [{ id: 'welcome', name: 'Lifesaver Initiate', threshold: 0, icon: '', desc: 'Registered as a voluntary blood donor' }],
        isVerified: false
      });
    } else if (role === 'hospital_staff') {
      await Hospital.create({
        name: `${user.name} Medical Center`,
        licenseNumber: `HOSP-${Math.floor(100000 + Math.random() * 900000)}`,
        address: `${user.city} Healthcare Ave`,
        city: user.city,
        contactPhone: cleanPhone || '+1 (555) 012-3456',
        email: user.email,
        location: { type: 'Point', coordinates: coords },
        isVerified: false
      });
    }

    let emailDeliveryError = null;
    let emailDeliverySuccess = false;
    let otpExpiresAt = new Date(Date.now() + getOtpTtlMs()).toISOString();
    try {
      const { code, challenge } = await createChallenge({
        userId: user._id || user.id,
        channel: 'email',
        destination: user.email,
        purpose: 'email_verification'
      });
      otpExpiresAt = challenge.expiresAt;
      await sendEmailOtp(user.email, code);
      emailDeliverySuccess = true;
    } catch (err) {
      emailDeliveryError = err.message;
      emailDeliverySuccess = false;
    }

    // Issue ONLY a limited pending-verification token until email OTP is verified
    const pendingToken = generatePendingVerificationToken({
      id: user._id || user.id,
      email: user.email,
      role: user.role
    });

    const responseMessage = emailDeliverySuccess
      ? 'Account created successfully. A 6-digit verification code has been sent to your email.'
      : `Account created. Email delivery notice: ${emailDeliveryError}`;

    res.status(201).json({
      success: true,
      message: responseMessage,
      verificationRequired: true,
      emailDeliverySuccess,
      emailDeliveryError,
      otpExpiresAt,
      resendCooldownSeconds: Math.ceil(getResendCooldownMs() / 1000),
      token: pendingToken,
      tokenType: 'email_verification_pending',
      user: publicUser(user),
      donorProfile
    });
  } catch (err) {
    next(err);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password, portal } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please enter both email and password.' });
    }

    const wrongCredsMessage = portal === 'admin'
      ? 'Enter admin credentials.'
      : portal === 'user'
        ? 'Enter valid credentials.'
        : 'Invalid email or password.';

    const cleanEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: cleanEmail });
    if (!user) {
      return res.status(401).json({ success: false, message: wrongCredsMessage });
    }

    if (user.status === 'suspended') {
      return res.status(403).json({ success: false, message: 'Account is suspended. Please contact administrator.' });
    }

    const isMatch = verifyPassword(String(password), user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: wrongCredsMessage });
    }

    if (portal === 'admin' && user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Enter admin credentials.'
      });
    }

    if (portal === 'user' && user.role === 'admin') {
      return res.status(401).json({
        success: false,
        message: 'Enter valid credentials.'
      });
    }

    // Strictly check emailVerified from database before issuing a full-access token
    if (!user.emailVerified) {
      let emailDeliverySuccess = false;
      let emailDeliveryError = null;
      let otpExpiresAt = null;
      let cooldownRemaining = 0;

      try {
        const { code, challenge } = await createChallenge({
          userId: user._id || user.id,
          channel: 'email',
          destination: user.email,
          purpose: 'email_verification'
        });
        otpExpiresAt = challenge.expiresAt;
        await sendEmailOtp(user.email, code);
        emailDeliverySuccess = true;
      } catch (err) {
        emailDeliveryError = err.message;
        if (err.waitSeconds) cooldownRemaining = err.waitSeconds;
      }

      const pendingToken = generatePendingVerificationToken({
        id: user._id || user.id,
        email: user.email,
        role: user.role
      });

      return res.status(403).json({
        success: false,
        code: 'EMAIL_NOT_VERIFIED',
        verificationRequired: true,
        message: emailDeliverySuccess
          ? 'Email verification required. A fresh 6-digit verification code has been sent to your email.'
          : 'Email verification required. Please verify your email OTP to access your dashboard.',
        emailDeliverySuccess,
        emailDeliveryError,
        otpExpiresAt,
        cooldownRemaining,
        resendCooldownSeconds: Math.ceil(getResendCooldownMs() / 1000),
        token: pendingToken,
        tokenType: 'email_verification_pending',
        user: publicUser(user)
      });
    }

    const token = generateToken({ id: user._id || user.id, email: user.email, role: user.role });
    const donorProfile = user.role === 'donor' ? await DonorProfile.findOne({ userId: user._id || user.id }) : null;

    res.json({
      success: true,
      message: 'Logged in successfully.',
      verificationRequired: false,
      token,
      tokenType: 'access',
      user: publicUser(user),
      donorProfile
    });
  } catch (err) {
    next(err);
  }
};

exports.getMe = async (req, res, next) => {
  try {
    const user = req.user;
    const userId = user._id || user.id;
    const donorProfile = user.emailVerified && user.role === 'donor'
      ? await DonorProfile.findOne({ userId })
      : null;

    let verificationRecord = null;
    if (user.emailVerified) {
      const records = await VerificationRecord.find({ entityId: userId });
      if (records && records.length > 0) {
        verificationRecord = stripFileData(records.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0]);
      }
    }

    let otpExpiresAt = null;
    if (!user.emailVerified) {
      const activeChallenges = await OtpChallenge.find({
        userId,
        channel: 'email',
        consumedAt: null
      });
      if (activeChallenges && activeChallenges.length > 0) {
        const latest = activeChallenges.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0];
        if (new Date(latest.expiresAt) > new Date()) {
          otpExpiresAt = latest.expiresAt;
        }
      }
    }

    res.json({
      success: true,
      tokenType: req.tokenType || 'access',
      verificationRequired: !user.emailVerified,
      otpExpiresAt,
      user: { ...publicUser(user), notificationPreferences: user.notificationPreferences },
      donorProfile,
      verificationRecord
    });
  } catch (err) {
    next(err);
  }
};

exports.sendEmailVerification = async (req, res, next) => {
  try {
    const user = req.user;
    if (user.emailVerified) {
      return res.json({ success: true, message: 'Your email is already verified.', emailVerified: true });
    }

    const { code, challenge } = await createChallenge({
      userId: user._id || user.id,
      channel: 'email',
      destination: user.email,
      purpose: 'email_verification'
    });

    await sendEmailOtp(user.email, code);

    res.json({
      success: true,
      message: 'A 6-digit verification code was successfully sent to your email.',
      otpExpiresAt: challenge.expiresAt,
      resendCooldownSeconds: Math.ceil(getResendCooldownMs() / 1000)
    });
  } catch (err) {
    const statusCode = err.statusCode || 500;
    res.status(statusCode).json({
      success: false,
      message: err.message,
      waitSeconds: err.waitSeconds || 0
    });
  }
};

exports.verifyEmail = async (req, res, next) => {
  try {
    const user = req.user;
    const code = req.body.code;

    if (!code) {
      return res.status(400).json({ success: false, message: 'Please provide the 6-digit verification code.' });
    }

    await verifyChallenge({
      userId: user._id || user.id,
      channel: 'email',
      code,
      purpose: 'email_verification'
    });

    // Only update emailVerified — keep administrative/document isVerified separate
    user.emailVerified = true;
    await user.save();

    // Issue a fresh full-access JWT now that emailVerified is true
    const token = generateToken({ id: user._id || user.id, email: user.email, role: user.role });
    const donorProfile = user.role === 'donor'
      ? await DonorProfile.findOne({ userId: user._id || user.id })
      : null;

    res.json({
      success: true,
      message: 'Email verified successfully. Your dashboard is now unlocked.',
      token,
      tokenType: 'access',
      user: publicUser(user),
      donorProfile
    });
  } catch (err) {
    const statusCode = err.statusCode || 400;
    res.status(statusCode).json({
      success: false,
      message: err.message
    });
  }
};

exports.updateProfile = async (req, res, next) => {
  try {
    const user = req.user;
    const { name, phone, city, notificationPreferences } = req.body;

    if (name && typeof name === 'string' && name.trim().length >= 2) user.name = name.trim();
    if (phone !== undefined) {
      const cleanPhone = String(phone).trim();
      if (cleanPhone && !validatePhone(cleanPhone)) {
        return res.status(400).json({
          success: false,
          message: 'Phone number must be in international E.164 format (e.g. +919876543210).'
        });
      }
      user.phone = cleanPhone;
    }
    if (city) user.city = String(city).trim();
    if (notificationPreferences) user.notificationPreferences = { ...user.notificationPreferences, ...notificationPreferences };

    await user.save();

    let donorProfile = null;
    if (user.role === 'donor') {
      const profile = await DonorProfile.findOne({ userId: user._id || user.id });
      if (profile) {
        if (name) profile.name = user.name;
        if (city) {
          profile.city = user.city;
          profile.addressApprox = `${user.city} General Area`;
        }
        await profile.save();
        donorProfile = profile;
      }
    }

    res.json({
      success: true,
      message: 'Profile updated successfully.',
      user: { ...publicUser(user), notificationPreferences: user.notificationPreferences },
      donorProfile
    });
  } catch (err) {
    next(err);
  }
};

exports.changePassword = async (req, res, next) => {
  try {
    const user = req.user;
    const { currentPassword, newPassword } = req.body || {};

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, message: 'Please provide both current and new passwords.' });
    }
    if (String(newPassword).length < 8) {
      return res.status(400).json({ success: false, message: 'New password must be at least 8 characters long.' });
    }
    if (!verifyPassword(String(currentPassword), user.password)) {
      return res.status(401).json({ success: false, message: 'Current password is incorrect.' });
    }

    user.password = hashPassword(String(newPassword));
    await user.save();

    await AuditLog.create({
      action: 'PASSWORD_CHANGED',
      performedBy: user._id || user.id,
      performedByName: user.name,
      targetEntity: 'User',
      entityId: user._id || user.id,
      details: { email: user.email },
      timestamp: new Date().toISOString()
    });

    res.json({ success: true, message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
};

exports.deleteAccount = async (req, res, next) => {
  try {
    const user = req.user;
    const userId = user._id || user.id;
    const { password } = req.body || {};

    if (!password || typeof password !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Current password is required to permanently delete your account.'
      });
    }

    if (!verifyPassword(String(password), user.password)) {
      return res.status(401).json({
        success: false,
        message: 'Incorrect password. Please try again.'
      });
    }

    await Promise.all([
      OtpChallenge.deleteMany({ userId }),
      DonorProfile.deleteMany({ userId }),
      Notification.deleteMany({ userId }),
      user.role === "hospital_staff" ? Hospital.deleteMany({ email: user.email }) : Promise.resolve()
    ]);

    await User.deleteOne({ _id: userId });

    await AuditLog.create({
      action: "ACCOUNT_DELETED",
      performedBy: userId,
      performedByName: user.name,
      targetEntity: "USER",
      entityId: userId,
      details: { email: user.email, role: user.role },
      timestamp: new Date().toISOString()
    });

    res.json({
      success: true,
      message: "Your account and associated profile data have been permanently deleted."
    });
  } catch (err) {
    next(err);
  }
};

exports.forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body || {};
    if (!email || typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
      return res.status(400).json({ success: false, message: 'Please provide a valid email address.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: cleanEmail });
    if (user && user.status !== 'suspended') {
      try {
        const { code } = await createChallenge({
          userId: user._id || user.id,
          channel: 'email',
          destination: user.email,
          purpose: 'password_reset'
        });
        await sendEmailOtp(user.email, code);
      } catch (err) {
        if (err.statusCode === 429) {
          return res.status(429).json({
            success: false,
            message: err.message,
            waitSeconds: err.waitSeconds || 0
          });
        }
        return res.status(err.statusCode || 502).json({
          success: false,
          message: err.message || 'Unable to send password reset verification code.'
        });
      }
    }

    res.json({
      success: true,
      message: 'If an account exists for this email, a 6-digit password reset code has been sent.'
    });
  } catch (err) {
    next(err);
  }
};

exports.resetPassword = async (req, res, next) => {
  try {
    const { email, code, newPassword } = req.body || {};
    if (!email || !EMAIL_REGEX.test(String(email).trim())) {
      return res.status(400).json({ success: false, message: 'Please provide a valid email address.' });
    }
    if (!code) {
      return res.status(400).json({ success: false, message: 'Please provide the 6-digit verification code.' });
    }
    if (!newPassword || String(newPassword).length < 8) {
      return res.status(400).json({ success: false, message: 'New password must be at least 8 characters long.' });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: cleanEmail });
    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid verification code or email address.' });
    }

    try {
      await verifyChallenge({
        userId: user._id || user.id,
        channel: 'email',
        code,
        purpose: 'password_reset',
        destination: cleanEmail
      });
    } catch (err) {
      return res.status(err.statusCode || 400).json({
        success: false,
        message: err.message
      });
    }

    user.password = hashPassword(String(newPassword));
    await user.save();

    await AuditLog.create({
      action: 'PASSWORD_RESET_VIA_OTP',
      performedBy: user._id || user.id,
      performedByName: user.name,
      targetEntity: 'User',
      entityId: user._id || user.id,
      details: { email: user.email },
      timestamp: new Date().toISOString()
    });

    res.json({
      success: true,
      message: 'Password reset successfully. You can now sign in with your new password.'
    });
  } catch (err) {
    next(err);
  }
};
