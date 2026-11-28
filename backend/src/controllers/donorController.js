const { DonorProfile, DonationRecord, User, VerificationRecord } = require('../models');
const { calculateHaversineKm } = require('../config/db');
const { validatePhone } = require('../services/verificationService');
const { stripFileData } = require('./verificationController');

exports.findDonors = async (req, res, next) => {
  try {
    const { bloodGroup, city, q, availableOnly, verifiedOnly, maxDistanceKm, userLat, userLng } = req.query;

    const query = {};
    if (bloodGroup && bloodGroup !== 'ALL') {
      query.bloodGroup = bloodGroup;
    }
    if (availableOnly === 'true') {
      query.isAvailable = true;
    }
    if (verifiedOnly === 'true') {
      query.isVerified = true;
    }

    let donors = await DonorProfile.find(query);
    const searchTerm = String(q || city || '').trim().toLowerCase();
    if (searchTerm) {
      donors = donors.filter(d =>
        String(d.name || '').toLowerCase().includes(searchTerm) ||
        String(d.city || '').toLowerCase().includes(searchTerm) ||
        String(d.addressApprox || '').toLowerCase().includes(searchTerm)
      );
    }

    // If user provided coordinates, calculate distance & sort
    const refLat = userLat ? parseFloat(userLat) : 27.4924; // Default Mathura
    const refLng = userLng ? parseFloat(userLng) : 77.6737;

    const maxDist = maxDistanceKm ? parseFloat(maxDistanceKm) : 100;

    let sanitized = donors.map(d => {
      let dLng = 77.6737, dLat = 27.4924;
      if (d.location && d.location.coordinates && d.location.coordinates.length >= 2) {
        dLng = d.location.coordinates[0];
        dLat = d.location.coordinates[1];
      }
      const distKm = Math.round(calculateHaversineKm(refLng, refLat, dLng, dLat) * 10) / 10;

      // Do NOT reveal exact residential address or private phone!
      return {
        id: d._id || d.id,
        userId: d.userId,
        name: d.name,
        bloodGroup: d.bloodGroup,
        isAvailable: d.isAvailable,
        isVerified: d.isVerified,
        city: d.city,
        addressApprox: d.addressApprox || `${d.city} General Area`,
        distanceKm: distKm,
        totalDonations: d.totalDonations || 0,
        rewardPoints: d.rewardPoints || 0,
        badges: d.badges || [],
        responseRate: Math.round((d.responseRate || 0.95) * 100),
        location: {
          type: 'Point',
          coordinates: [dLng, dLat]
        }
      };
    });

    if (maxDistanceKm) {
      sanitized = sanitized.filter(d => d.distanceKm <= maxDist);
    }

    sanitized.sort((a, b) => a.distanceKm - b.distanceKm);

    res.json({
      success: true,
      count: sanitized.length,
      donors: sanitized
    });
  } catch (err) {
    next(err);
  }
};

exports.getDonorById = async (req, res, next) => {
  try {
    const donor = await DonorProfile.findById(req.params.id);
    if (!donor) {
      return res.status(404).json({ success: false, message: 'Donor profile not found.' });
    }

    // Public sanitized representation
    res.json({
      success: true,
      donor: {
        id: donor._id || donor.id,
        name: donor.name,
        bloodGroup: donor.bloodGroup,
        isAvailable: donor.isAvailable,
        isVerified: donor.isVerified,
        city: donor.city,
        addressApprox: donor.addressApprox,
        totalDonations: donor.totalDonations,
        badges: donor.badges,
        responseRate: Math.round((donor.responseRate || 0.95) * 100)
      }
    });
  } catch (err) {
    next(err);
  }
};

exports.toggleAvailability = async (req, res, next) => {
  try {
    const profile = await DonorProfile.findOne({ userId: req.user._id || req.user.id });
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Donor profile not found.' });
    }

    const nextAvailable = !profile.isAvailable;
    if (nextAvailable && profile.nextEligibleDate && new Date(profile.nextEligibleDate) > new Date()) {
      const daysLeft = Math.ceil((new Date(profile.nextEligibleDate) - new Date()) / (1000 * 60 * 60 * 24));
      return res.status(400).json({
        success: false,
        message: `Cannot mark available during 56-day WHO recovery interval (${daysLeft} day(s) remaining).`
      });
    }

    profile.isAvailable = nextAvailable;
    await profile.save();

    res.json({
      success: true,
      message: `Availability updated to ${profile.isAvailable ? 'AVAILABLE' : 'BUSY / AWAY'}.`,
      isAvailable: profile.isAvailable
    });
  } catch (err) {
    next(err);
  }
};

exports.getDonorHistory = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const profile = await DonorProfile.findOne({ userId });
    const records = await DonationRecord.find({ donorId: userId });
    const verifications = await VerificationRecord.find({ entityId: userId });
    const latestVerification = verifications && verifications.length > 0
      ? stripFileData(verifications.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0])
      : null;

    // WHO 56-day clinical interval computation
    const now = new Date();
    let daysUntilEligible = 0;
    let isEligibleToday = true;

    if (profile && profile.lastDonationDate) {
      const last = new Date(profile.lastDonationDate);
      const eligible = new Date(last.getTime() + 56 * 24 * 60 * 60 * 1000);
      if (eligible > now) {
        daysUntilEligible = Math.ceil((eligible - now) / (1000 * 60 * 60 * 24));
        isEligibleToday = false;
      }
    }

    res.json({
      success: true,
      history: records,
      profile,
      verificationRecord: latestVerification,
      clinicalReminders: {
        isEligibleToday,
        daysUntilEligible,
        guideline: 'WHO & National Blood Transfusion Council recommend an advisory 56-day recovery interval between whole blood donations.'
      }
    });
  } catch (err) {
    next(err);
  }
};

exports.updateDonorProfile = async (req, res, next) => {
  try {
    const user = req.user;
    const userId = user._id || user.id;
    const {
      name,
      phone,
      city,
      bloodGroup,
      addressApprox,
      lastDonationDate,
      isAvailable,
      medicalClearance,
      notificationPreferences
    } = req.body || {};

    const validGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
    if (bloodGroup && !validGroups.includes(bloodGroup)) {
      return res.status(400).json({ success: false, message: 'Invalid blood group specified.' });
    }

    if (phone !== undefined) {
      const cleanPhone = String(phone).trim();
      if (cleanPhone && !validatePhone(cleanPhone)) {
        return res.status(400).json({
          success: false,
          message: 'Phone number must be in international E.164 format (e.g., +919876543210).'
        });
      }
      user.phone = cleanPhone;
    }

    if (name && typeof name === 'string' && name.trim().length >= 2) {
      user.name = name.trim();
    }
    if (city && typeof city === 'string' && city.trim()) {
      user.city = city.trim();
    }
    if (notificationPreferences) {
      user.notificationPreferences = { ...user.notificationPreferences, ...notificationPreferences };
    }
    await user.save();

    let profile = await DonorProfile.findOne({ userId });
    if (!profile) {
      profile = await DonorProfile.create({
        userId,
        name: user.name,
        bloodGroup: bloodGroup || 'O+',
        city: user.city,
        addressApprox: addressApprox || `${user.city} General Area`,
        isAvailable: typeof isAvailable === 'boolean' ? isAvailable : true,
        isVerified: Boolean(user.isVerified)
      });
    } else {
      profile.name = user.name;
      profile.city = user.city;
      if (bloodGroup) profile.bloodGroup = bloodGroup;
      if (addressApprox !== undefined) profile.addressApprox = String(addressApprox).trim() || `${user.city} General Area`;
      if (typeof isAvailable === 'boolean') profile.isAvailable = isAvailable;
      if (medicalClearance && typeof medicalClearance === 'object') {
        profile.medicalClearance = {
          ...(profile.medicalClearance || {}),
          ...medicalClearance
        };
      }
      if (lastDonationDate !== undefined) {
        if (lastDonationDate === '' || lastDonationDate === null) {
          profile.lastDonationDate = null;
          profile.nextEligibleDate = null;
        } else {
          const parsed = new Date(lastDonationDate);
          if (!Number.isNaN(parsed.getTime())) {
            profile.lastDonationDate = parsed.toISOString();
            profile.nextEligibleDate = new Date(parsed.getTime() + 56 * 24 * 60 * 60 * 1000).toISOString();
          }
        }
      }
      await profile.save();
    }

    res.json({
      success: true,
      message: 'Donor profile updated successfully.',
      user: {
        id: user._id || user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        city: user.city,
        phone: user.phone || '',
        isVerified: Boolean(user.isVerified),
        emailVerified: Boolean(user.emailVerified),
        status: user.status || 'active',
        notificationPreferences: user.notificationPreferences
      },
      profile
    });
  } catch (err) {
    next(err);
  }
};
