const { User, DonorProfile, BloodRequest, DonationRecord, VerificationRecord, OtpChallenge, Notification, AuditLog } = require('../models');
const { hashPassword } = require('../services/authService');
const {
  createChallenge,
  verifyChallenge,
  sendEmailOtp,
  validatePhone,
  getResendCooldownMs
} = require('../services/verificationService');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VALID_ROLES = ['donor', 'recipient', 'admin'];
const VALID_GROUPS = ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'];

exports.getDashboardStats = async (req, res, next) => {
  try {
    const [allUsers, allDonors, allRequests, pendingVerifications, auditLogs] = await Promise.all([
      User.find({}),
      DonorProfile.find({}),
      BloodRequest.find({}),
      VerificationRecord.countDocuments({ status: 'PENDING' }),
      AuditLog.find({})
    ]);

    const totalUsers = allUsers.length;
    const totalDonors = allDonors.length;
    const totalRecipients = allUsers.filter(u => u.role === 'recipient').length;
    const availableDonors = allDonors.filter(d => d.isAvailable).length;

    const activeStatuses = new Set(['Pending', 'Matching', 'Donor_Contacted', 'Accepted']);
    const activeRequests = allRequests.filter(r => activeStatuses.has(r.status)).length;
    const fulfilledRequests = allRequests.filter(r => r.status === 'Fulfilled').length;
    const activeSOS = allRequests.filter(r => r.isEmergencySOS && activeStatuses.has(r.status)).length;

    const bloodGroups = ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'];
    const bloodGroupDistribution = bloodGroups.map(bg => ({
      bloodGroup: bg,
      total: allDonors.filter(d => d.bloodGroup === bg).length,
      available: allDonors.filter(d => d.bloodGroup === bg && d.isAvailable).length
    }));

    const recentLogs = auditLogs.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)).slice(0, 10);

    res.json({
      success: true,
      stats: {
        totalUsers,
        totalDonors,
        availableDonors,
        totalRecipients,
        activeRequests,
        fulfilledRequests,
        activeSOS,
        pendingVerifications,
        bloodGroupDistribution
      },
      recentLogs
    });
  } catch (err) {
    next(err);
  }
};

exports.getUsers = async (req, res, next) => {
  try {
    const { role, status } = req.query;
    const query = {};
    if (role && role !== 'ALL') query.role = role;
    if (status) query.status = status;

    const [users, donorProfiles] = await Promise.all([
      User.find(query),
      DonorProfile.find({})
    ]);

    const profileByUserId = new Map(donorProfiles.map(d => [String(d.userId), d]));
    const sanitized = users.map(u => {
      const uid = String(u._id || u.id);
      const prof = profileByUserId.get(uid);
      return {
        id: u._id || u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        city: u.city,
        phone: u.phone,
        isVerified: Boolean(u.isVerified),
        emailVerified: Boolean(u.emailVerified),
        status: u.status || 'active',
        bloodGroup: prof?.bloodGroup || null,
        isAvailable: prof ? Boolean(prof.isAvailable) : null,
        totalDonations: prof?.totalDonations ?? 0,
        createdAt: u.createdAt
      };
    });

    res.json({
      success: true,
      count: sanitized.length,
      users: sanitized
    });
  } catch (err) {
    next(err);
  }
};

exports.updateUserStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['active', 'suspended', 'pending'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status.' });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    user.status = status;
    await user.save();

    await AuditLog.create({
      action: `USER_STATUS_${status.toUpperCase()}`,
      performedBy: req.user._id || req.user.id,
      performedByName: req.user.name,
      targetEntity: 'User',
      entityId: user._id || user.id,
      details: { newStatus: status },
      timestamp: new Date().toISOString()
    });

    res.json({
      success: true,
      message: `User status updated to ${status}.`,
      user: { id: user._id || user.id, name: user.name, status: user.status }
    });
  } catch (err) {
    next(err);
  }
};

exports.verifyUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const nextVerified = typeof req.body?.isVerified === 'boolean' ? req.body.isVerified : !user.isVerified;
    user.isVerified = nextVerified;
    await user.save();

    if (user.role === 'donor') {
      const donor = await DonorProfile.findOne({ userId: user._id || user.id });
      if (donor) {
        donor.isVerified = nextVerified;
        await donor.save();
      }
    }

    await AuditLog.create({
      action: nextVerified ? 'USER_MEDICAL_VERIFIED' : 'USER_VERIFICATION_REVOKED',
      performedBy: req.user._id || req.user.id,
      performedByName: req.user.name,
      targetEntity: 'User',
      entityId: user._id || user.id,
      details: { isVerified: nextVerified },
      timestamp: new Date().toISOString()
    });

    res.json({
      success: true,
      message: `User ${nextVerified ? 'verified' : 'unverified'} successfully.`,
      user: { id: user._id || user.id, name: user.name, isVerified: user.isVerified }
    });
  } catch (err) {
    next(err);
  }
};

exports.getAuditLogs = async (req, res, next) => {
  try {
    const logs = await AuditLog.find({});
    res.json({
      success: true,
      logs: logs.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)).slice(0, 50)
    });
  } catch (err) {
    next(err);
  }
};

exports.sendCreateUserOtp = async (req, res, next) => {
  try {
    const cleanEmail = String(req.body?.email || '').trim().toLowerCase();
    if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
      return res.status(400).json({ success: false, message: 'Please provide a valid email address first.' });
    }

    const existing = await User.findOne({ email: cleanEmail });
    if (existing) {
      return res.status(400).json({ success: false, message: 'An account with this email already exists.' });
    }

    const { code, challenge } = await createChallenge({
      userId: `admin_create_${cleanEmail}`,
      channel: 'email',
      destination: cleanEmail,
      purpose: 'admin_account_creation'
    });

    await sendEmailOtp(cleanEmail, code);

    res.json({
      success: true,
      message: `6-digit verification code sent to ${cleanEmail}.`,
      otpExpiresAt: challenge.expiresAt,
      resendCooldownSeconds: Math.ceil(getResendCooldownMs() / 1000)
    });
  } catch (err) {
    const statusCode = err.statusCode || 500;
    res.status(statusCode).json({
      success: false,
      message: err.message || 'Failed to send verification OTP.',
      waitSeconds: err.waitSeconds || 0
    });
  }
};

exports.createUser = async (req, res, next) => {
  try {
    const {
      name,
      email,
      password,
      role = 'donor',
      city = 'Mathura',
      phone = '',
      bloodGroup = 'O+',
      isVerified = true,
      otpCode
    } = req.body || {};

    if (!name || String(name).trim().length < 2) {
      return res.status(400).json({ success: false, message: 'Name must be at least 2 characters.' });
    }
    if (!email || !EMAIL_REGEX.test(String(email).trim())) {
      return res.status(400).json({ success: false, message: 'Please provide a valid email address.' });
    }
    if (!password || String(password).length < 8) {
      return res.status(400).json({ success: false, message: 'Password must be at least 8 characters.' });
    }
    if (!VALID_ROLES.includes(role)) {
      return res.status(400).json({ success: false, message: `Role must be one of: ${VALID_ROLES.join(', ')}.` });
    }
    if (role === 'donor' && !VALID_GROUPS.includes(bloodGroup)) {
      return res.status(400).json({ success: false, message: 'Invalid blood group.' });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const cleanPhone = String(phone || '').trim();
    if (cleanPhone && !validatePhone(cleanPhone)) {
      return res.status(400).json({ success: false, message: 'Phone must be in E.164 format (e.g. +919876543210).' });
    }

    const existing = await User.findOne({ email: cleanEmail });
    if (existing) {
      return res.status(400).json({ success: false, message: 'An account with this email already exists.' });
    }

    try {
      await verifyChallenge({
        userId: `admin_create_${cleanEmail}`,
        channel: 'email',
        code: otpCode,
        purpose: 'admin_account_creation',
        destination: cleanEmail
      });
    } catch (otpErr) {
      return res.status(otpErr.statusCode || 400).json({
        success: false,
        message: otpErr.message || 'Valid 6-digit email OTP is required.'
      });
    }

    const coords = [77.6737, 27.4924];
    const user = await User.create({
      name: String(name).trim(),
      email: cleanEmail,
      password: hashPassword(String(password)),
      role,
      phone: cleanPhone,
      city: String(city || 'Mathura').trim(),
      location: { type: 'Point', coordinates: coords },
      isVerified: Boolean(isVerified),
      emailVerified: true,
      status: 'active'
    });

    if (role === 'donor') {
      await DonorProfile.create({
        userId: user._id || user.id,
        name: user.name,
        bloodGroup,
        isAvailable: true,
        city: user.city,
        addressApprox: `${user.city} Area`,
        location: { type: 'Point', coordinates: coords },
        rewardPoints: 100,
        badges: [{ id: 'welcome', name: 'Lifesaver Initiate', threshold: 0, icon: '', desc: 'Registered via Admin Portal' }],
        isVerified: Boolean(isVerified)
      });
    }

    await AuditLog.create({
      action: 'ADMIN_USER_CREATED',
      performedBy: req.user._id || req.user.id,
      performedByName: req.user.name,
      targetEntity: 'User',
      entityId: user._id || user.id,
      details: { email: user.email, role: user.role },
      timestamp: new Date().toISOString()
    });

    res.status(201).json({
      success: true,
      message: `${role.charAt(0).toUpperCase() + role.slice(1)} account created successfully.`,
      user: { id: user._id || user.id, name: user.name, email: user.email, role: user.role }
    });
  } catch (err) {
    next(err);
  }
};

exports.updateUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const { name, city, phone, role, bloodGroup, isAvailable, isVerified, emailVerified } = req.body || {};

    if (name && String(name).trim().length >= 2) user.name = String(name).trim();
    if (city && String(city).trim()) user.city = String(city).trim();
    if (phone !== undefined) {
      const cleanPhone = String(phone).trim();
      if (cleanPhone && !validatePhone(cleanPhone)) {
        return res.status(400).json({ success: false, message: 'Phone must be in E.164 format (e.g. +919876543210).' });
      }
      user.phone = cleanPhone;
    }
    if (role && VALID_ROLES.includes(role)) user.role = role;
    if (typeof isVerified === 'boolean') user.isVerified = isVerified;
    if (typeof emailVerified === 'boolean') user.emailVerified = emailVerified;

    await user.save();

    if (user.role === 'donor') {
      let profile = await DonorProfile.findOne({ userId: user._id || user.id });
      if (!profile) {
        profile = await DonorProfile.create({
          userId: user._id || user.id,
          name: user.name,
          bloodGroup: VALID_GROUPS.includes(bloodGroup) ? bloodGroup : 'O+',
          isAvailable: typeof isAvailable === 'boolean' ? isAvailable : true,
          city: user.city,
          addressApprox: `${user.city} Area`,
          location: user.location || { type: 'Point', coordinates: [77.6737, 27.4924] },
          isVerified: Boolean(user.isVerified)
        });
      } else {
        profile.name = user.name;
        profile.city = user.city;
        profile.isVerified = Boolean(user.isVerified);
        if (bloodGroup && VALID_GROUPS.includes(bloodGroup)) profile.bloodGroup = bloodGroup;
        if (typeof isAvailable === 'boolean') profile.isAvailable = isAvailable;
        await profile.save();
      }
    }

    await AuditLog.create({
      action: 'ADMIN_USER_UPDATED',
      performedBy: req.user._id || req.user.id,
      performedByName: req.user.name,
      targetEntity: 'User',
      entityId: user._id || user.id,
      details: { email: user.email, role: user.role },
      timestamp: new Date().toISOString()
    });

    res.json({ success: true, message: 'User account updated successfully.' });
  } catch (err) {
    next(err);
  }
};

exports.deleteUser = async (req, res, next) => {
  try {
    const targetId = req.params.id;
    const currentAdminId = String(req.user._id || req.user.id);
    if (String(targetId) === currentAdminId) {
      return res.status(400).json({ success: false, message: 'You cannot delete your own active admin account.' });
    }

    const user = await User.findById(targetId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const uid = user._id || user.id;
    await Promise.all([
      DonorProfile.deleteMany({ userId: uid }),
      OtpChallenge.deleteMany({ userId: uid }),
      Notification.deleteMany({ userId: uid })
    ]);
    await User.deleteOne({ _id: uid });

    // Remove from cached matchedDonors
    const reqs = await BloodRequest.find({});
    for (const r of reqs) {
      if (Array.isArray(r.matchedDonors)) {
        const nextMatches = r.matchedDonors.filter(m => String(m.donorId) !== String(uid));
        if (nextMatches.length !== r.matchedDonors.length) {
          r.matchedDonors = nextMatches;
          await r.save();
        }
      }
    }

    await AuditLog.create({
      action: 'ADMIN_USER_DELETED',
      performedBy: currentAdminId,
      performedByName: req.user.name,
      targetEntity: 'User',
      entityId: uid,
      details: { email: user.email, name: user.name },
      timestamp: new Date().toISOString()
    });

    res.json({ success: true, message: `Deleted user ${user.name} (${user.email}).` });
  } catch (err) {
    next(err);
  }
};

exports.getDonorProfiles = async (req, res, next) => {
  try {
    const [profiles, users] = await Promise.all([DonorProfile.find({}), User.find({})]);
    const userMap = new Map(users.map(u => [String(u._id || u.id), u]));
    const list = profiles.map(p => {
      const u = userMap.get(String(p.userId));
      return {
        id: p._id || p.id,
        userId: p.userId,
        name: p.name,
        email: u?.email || null,
        orphaned: !u,
        bloodGroup: p.bloodGroup,
        city: p.city,
        addressApprox: p.addressApprox,
        isAvailable: Boolean(p.isAvailable),
        isVerified: Boolean(p.isVerified),
        totalDonations: p.totalDonations || 0,
        rewardPoints: p.rewardPoints || 0,
        lastDonationDate: p.lastDonationDate || null
      };
    });
    res.json({ success: true, count: list.length, donors: list });
  } catch (err) {
    next(err);
  }
};

exports.deleteDonorProfile = async (req, res, next) => {
  try {
    const profile = await DonorProfile.findById(req.params.id);
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Donor profile not found.' });
    }
    const pid = profile._id || profile.id;
    await DonorProfile.deleteOne({ _id: pid });

    const reqs = await BloodRequest.find({});
    for (const r of reqs) {
      if (Array.isArray(r.matchedDonors)) {
        const nextMatches = r.matchedDonors.filter(
          m => String(m.donorId) !== String(profile.userId) && m.name !== profile.name
        );
        if (nextMatches.length !== r.matchedDonors.length) {
          r.matchedDonors = nextMatches;
          await r.save();
        }
      }
    }

    await AuditLog.create({
      action: 'ADMIN_DONOR_PROFILE_DELETED',
      performedBy: req.user._id || req.user.id,
      performedByName: req.user.name,
      targetEntity: 'DonorProfile',
      entityId: pid,
      details: { name: profile.name, bloodGroup: profile.bloodGroup },
      timestamp: new Date().toISOString()
    });

    res.json({ success: true, message: `Donor profile "${profile.name}" deleted.` });
  } catch (err) {
    next(err);
  }
};

exports.recordDonation = async (req, res, next) => {
  try {
    const { donorProfileId, hospitalName = 'District Hospital & Blood Bank, Mathura', unitsDonated = 1 } = req.body || {};
    if (!donorProfileId) {
      return res.status(400).json({ success: false, message: 'Please select a donor profile.' });
    }

    const profile = await DonorProfile.findById(donorProfileId);
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Donor profile not found.' });
    }

    const now = new Date();
    const nextEligible = new Date(now.getTime() + 56 * 24 * 60 * 60 * 1000);
    const certNumber = `BC-IN-${now.getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`;

    const record = await DonationRecord.create({
      donorId: profile.userId,
      donorName: profile.name,
      hospitalName: String(hospitalName).trim(),
      unitsDonated: Number(unitsDonated) || 1,
      donationDate: now.toISOString(),
      bloodGroup: profile.bloodGroup,
      componentType: 'Whole Blood',
      verificationStatus: 'Verified',
      certificateNumber: certNumber,
      rewardPointsEarned: 100
    });

    profile.totalDonations = (profile.totalDonations || 0) + 1;
    profile.rewardPoints = (profile.rewardPoints || 0) + 100;
    profile.lastDonationDate = now.toISOString();
    profile.nextEligibleDate = nextEligible.toISOString();
    await profile.save();

    await AuditLog.create({
      action: 'ADMIN_DONATION_RECORDED',
      performedBy: req.user._id || req.user.id,
      performedByName: req.user.name,
      targetEntity: 'DonationRecord',
      entityId: record._id || record.id,
      details: { donorName: profile.name, bloodGroup: profile.bloodGroup, certNumber },
      timestamp: now.toISOString()
    });

    res.status(201).json({
      success: true,
      message: `Recorded verified donation for ${profile.name} (Certificate: ${certNumber}).`,
      record
    });
  } catch (err) {
    next(err);
  }
};

exports.deleteRequest = async (req, res, next) => {
  try {
    const request = await BloodRequest.findById(req.params.id);
    if (!request) {
      return res.status(404).json({ success: false, message: 'Blood request not found.' });
    }
    const rid = request._id || request.id;
    await BloodRequest.deleteOne({ _id: rid });

    await AuditLog.create({
      action: 'ADMIN_REQUEST_DELETED',
      performedBy: req.user._id || req.user.id,
      performedByName: req.user.name,
      targetEntity: 'BloodRequest',
      entityId: rid,
      details: { patientName: request.patientName, bloodGroup: request.bloodGroup },
      timestamp: new Date().toISOString()
    });

    res.json({ success: true, message: `Request for "${request.patientName}" deleted.` });
  } catch (err) {
    next(err);
  }
};
