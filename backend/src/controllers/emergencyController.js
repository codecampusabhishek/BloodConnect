const { BloodRequest } = require('../models');
const emergencyBroadcastService = require('../services/emergencyBroadcastService');

function sanitizePublicRequest(reqDoc, viewer) {
  if (viewer && viewer.emailVerified) return reqDoc;
  const responses = Array.isArray(reqDoc.donorResponses) ? reqDoc.donorResponses : [];
  return {
    _id: reqDoc._id,
    id: reqDoc.id || reqDoc._id,
    patientName: 'Verified Patient (Sign in to view)',
    requesterName: 'Protected Member',
    bloodGroup: reqDoc.bloodGroup,
    unitsNeeded: reqDoc.unitsNeeded,
    unitsFulfilled: reqDoc.unitsFulfilled || 0,
    hospitalName: reqDoc.hospitalName,
    hospitalAddress: reqDoc.hospitalAddress,
    city: reqDoc.city,
    urgencyLevel: reqDoc.urgencyLevel,
    requiredBy: reqDoc.requiredBy,
    status: reqDoc.status,
    isEmergencySOS: Boolean(reqDoc.isEmergencySOS),
    donorResponses: responses.map((r) => ({
      bloodGroup: r.bloodGroup,
      etaMinutes: r.etaMinutes,
      status: r.status,
      respondedAt: r.respondedAt,
      donorName: 'Verified Donor'
    })),
    createdAt: reqDoc.createdAt
  };
}

exports.broadcastEmergency = async (req, res, next) => {
  try {
    const { patientName, bloodGroup, unitsNeeded, hospitalName, hospitalAddress, city = 'Mathura', urgencyLevel = 'Critical', requiredBy, notes, coordinates } = req.body;

    if (!patientName || !bloodGroup || !unitsNeeded || !hospitalName) {
      return res.status(400).json({ success: false, message: 'Missing essential emergency broadcast parameters.' });
    }

    const coords = Array.isArray(coordinates) && coordinates.length === 2
      ? coordinates
      : [77.6737, 27.4924];

    // 1. Create or load BloodRequest with Critical urgency & SOS flag
    const request = await BloodRequest.create({
      requesterId: req.user._id || req.user.id,
      requesterName: req.user.name,
      patientName,
      bloodGroup,
      unitsNeeded: parseInt(unitsNeeded, 10),
      hospitalName,
      hospitalAddress: hospitalAddress || '',
      city,
      location: { type: 'Point', coordinates: coords },
      urgencyLevel: urgencyLevel || 'Critical',
      requiredBy: requiredBy || new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
      notes: notes || 'EMERGENCY SOS: Immediate donor needed.',
      status: 'Pending',
      isEmergencySOS: true
    });

    // 2. Broadcast via service
    const io = req.app.get('io') || null;
    const broadcastResult = await emergencyBroadcastService.broadcastSOS(request, io);

    res.status(201).json({
      success: true,
      message: `Emergency SOS broadcast dispatched to ${broadcastResult.notifiedDonorsCount} compatible nearby donors.`,
      request: broadcastResult.request,
      notifiedDonorsCount: broadcastResult.notifiedDonorsCount,
      topMatches: broadcastResult.topMatches
    });
  } catch (err) {
    next(err);
  }
};

exports.getActiveSOS = async (req, res, next) => {
  try {
    const activeRequests = await BloodRequest.find({
      isEmergencySOS: true,
      status: { $in: ['Pending', 'Matching', 'Donor_Contacted', 'Accepted'] }
    });

    res.json({
      success: true,
      count: activeRequests.length,
      emergencyRequests: activeRequests.map((r) => sanitizePublicRequest(r, req.user))
    });
  } catch (err) {
    next(err);
  }
};
