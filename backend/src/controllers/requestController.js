const { BloodRequest, DonorProfile, Notification } = require('../models');
const { RBC_COMPATIBILITY, findBestMatches } = require('../services/matchingEngine');

const VALID_CLOSE_STATUSES = ['Fulfilled', 'Cancelled', 'Expired'];

function sanitizeRequestForViewer(reqDoc, viewer) {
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

exports.createRequest = async (req, res, next) => {
  try {
    const { patientName, bloodGroup, unitsNeeded, hospitalName, hospitalAddress, city = 'Mathura', urgencyLevel = 'Urgent', requiredBy, notes, coordinates } = req.body;

    if (!patientName || !bloodGroup || !unitsNeeded || !hospitalName || !requiredBy) {
      return res.status(400).json({ success: false, message: 'Please provide all required blood request details.' });
    }

    const coords = Array.isArray(coordinates) && coordinates.length === 2
      ? coordinates
      : [77.6737, 27.4924];

    const bloodRequest = await BloodRequest.create({
      requesterId: req.user._id || req.user.id,
      requesterName: req.user.name,
      patientName,
      bloodGroup,
      unitsNeeded: parseInt(unitsNeeded, 10),
      hospitalName,
      hospitalAddress: hospitalAddress || '',
      city,
      location: { type: 'Point', coordinates: coords },
      urgencyLevel,
      requiredBy,
      notes: notes || '',
      status: 'Pending',
      isEmergencySOS: urgencyLevel === 'Critical'
    });

    // Auto calculate initial top matches
    const allDonors = await DonorProfile.find({ isAvailable: true });
    const matches = findBestMatches(allDonors, coords, bloodGroup, 10);
    bloodRequest.matchedDonors = matches.map(m => ({
      donorId: m.donor.userId || m.donor.id,
      name: m.donor.name,
      bloodGroup: m.donor.bloodGroup,
      distanceKm: m.distanceKm,
      score: m.score,
      reasons: m.reasons
    }));
    await bloodRequest.save();

    // Notify top matched donors and push live Socket.IO refresh
    const io = req.app?.get?.('io');
    for (const m of matches) {
      await Notification.create({
        userId: m.donor.userId || m.donor.id,
        title: `${bloodRequest.isEmergencySOS ? 'EMERGENCY SOS' : 'Urgent Blood Request'}: ${bloodGroup} Needed`,
        message: `${bloodRequest.patientName} at ${hospitalName} (${city}) needs ${bloodRequest.unitsNeeded} unit(s) of ${bloodGroup}.`,
        type: bloodRequest.isEmergencySOS ? 'EMERGENCY_SOS' : 'MATCHED_REQUEST',
        data: { requestId: bloodRequest._id || bloodRequest.id, bloodGroup, urgencyLevel }
      });
      if (io) {
        const dId = m.donor.userId || m.donor.id;
        io.to(`user_${dId}`).emit('new_blood_request', {
          request: bloodRequest,
          distanceKm: m.distanceKm,
          matchScore: m.score
        });
      }
    }

    if (io) {
      io.to('emergency_sos_room').emit('new_blood_request', { request: bloodRequest });
      if (bloodRequest.isEmergencySOS) {
        io.to('emergency_sos_room').emit('new_emergency_sos', {
          request: bloodRequest,
          matchCount: matches.length,
          timestamp: new Date().toISOString()
        });
      }
    }

    res.status(201).json({
      success: true,
      message: 'Blood request created successfully.',
      request: bloodRequest,
      initialMatchesCount: matches.length
    });
  } catch (err) {
    next(err);
  }
};

exports.getMyRequests = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const requests = await BloodRequest.find({ requesterId: userId });

    res.json({
      success: true,
      count: requests.length,
      requests: requests.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
    });
  } catch (err) {
    next(err);
  }
};

exports.getAllRequests = async (req, res, next) => {
  try {
    const { bloodGroup, urgency, status, activeOnly } = req.query;
    const query = {};
    if (bloodGroup && bloodGroup !== 'ALL') query.bloodGroup = bloodGroup;
    if (urgency) query.urgencyLevel = urgency;
    if (status) {
      query.status = status;
    } else if (activeOnly === 'true') {
      query.status = { $in: ['Pending', 'Matching', 'Donor_Contacted', 'Accepted'] };
    }

    const requests = await BloodRequest.find(query);
    requests.sort((a, b) => {
      if (Boolean(b.isEmergencySOS) !== Boolean(a.isEmergencySOS)) {
        return Number(Boolean(b.isEmergencySOS)) - Number(Boolean(a.isEmergencySOS));
      }
      return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
    });
    const sanitized = requests.map((r) => sanitizeRequestForViewer(r, req.user));
    res.json({
      success: true,
      count: sanitized.length,
      requests: sanitized
    });
  } catch (err) {
    next(err);
  }
};

exports.getRequestById = async (req, res, next) => {
  try {
    const request = await BloodRequest.findById(req.params.id);
    if (!request) {
      return res.status(404).json({ success: false, message: 'Blood request not found.' });
    }
    res.json({ success: true, request: sanitizeRequestForViewer(request, req.user) });
  } catch (err) {
    next(err);
  }
};

exports.respondToRequest = async (req, res, next) => {
  try {
    const { etaMinutes = 30 } = req.body;
    const request = await BloodRequest.findById(req.params.id);
    if (!request) {
      return res.status(404).json({ success: false, message: 'Blood request not found.' });
    }

    if (['Fulfilled', 'Cancelled', 'Expired'].includes(request.status)) {
      return res.status(400).json({
        success: false,
        message: `This request is already ${request.status.toLowerCase()} and no longer accepting responses.`
      });
    }

    const donorId = req.user._id || req.user.id;
    if (String(request.requesterId) === String(donorId)) {
      return res.status(403).json({
        success: false,
        message: 'You cannot respond as a donor to your own blood request.'
      });
    }

    const alreadyResponded = (request.donorResponses || []).some(r => String(r.donorId) === String(donorId));
    if (alreadyResponded) {
      return res.status(400).json({
        success: false,
        message: "You have already accepted this request."
      });
    }

    const profile = await DonorProfile.findOne({ userId: donorId });
    if (!profile) {
      return res.status(400).json({
        success: false,
        message: 'Donor profile not found. Please complete your donor profile before responding.'
      });
    }

    if (profile.nextEligibleDate && new Date(profile.nextEligibleDate) > new Date()) {
      const daysLeft = Math.ceil((new Date(profile.nextEligibleDate) - new Date()) / (1000 * 60 * 60 * 24));
      return res.status(400).json({
        success: false,
        message: `You are currently in your 56-day recovery window (${daysLeft} day(s) remaining before next eligible donation).`
      });
    }

    const compatibleGroups = RBC_COMPATIBILITY[request.bloodGroup] || [request.bloodGroup];
    if (!compatibleGroups.includes(profile.bloodGroup)) {
      return res.status(400).json({
        success: false,
        message: `Your blood group (${profile.bloodGroup}) is not clinically compatible for a ${request.bloodGroup} RBC request.`
      });
    }

    const newResponse = {
      donorId,
      donorName: req.user.name,
      bloodGroup: profile.bloodGroup,
      etaMinutes: parseInt(etaMinutes, 10) || 30,
      status: 'Accepted',
      respondedAt: new Date().toISOString()
    };

    request.donorResponses = [...(request.donorResponses || []), newResponse];
    request.status = 'Accepted';
    await request.save();

    // Notify requester
    await Notification.create({
      userId: request.requesterId,
      title: `Donor Response: ${req.user.name} is on the way!`,
      message: `Donor ${req.user.name} (${newResponse.bloodGroup}) accepted your request with an estimated arrival time of ${etaMinutes} minutes.`,
      type: 'REQUEST_ACCEPTED',
      data: { requestId: request._id || request.id }
    });

    const io = req.app?.get?.('io');
    if (io) {
      const payload = {
        requestId: request._id || request.id,
        donorName: req.user.name,
        bloodGroup: newResponse.bloodGroup,
        etaMinutes: newResponse.etaMinutes,
        status: request.status,
        timestamp: newResponse.respondedAt
      };
      io.to('emergency_sos_room').emit('donor_response_received', payload);
      io.to(`user_${request.requesterId}`).emit('donor_response_received', payload);
    }

    res.json({
      success: true,
      message: 'Thank you! Your donation response has been confirmed.',
      request
    });
  } catch (err) {
    next(err);
  }
};

exports.closeRequest = async (req, res, next) => {
  try {
    const { status = 'Fulfilled' } = req.body || {};
    if (!VALID_CLOSE_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Allowed values: ${VALID_CLOSE_STATUSES.join(', ')}.`
      });
    }

    const request = await BloodRequest.findById(req.params.id);
    if (!request) {
      return res.status(404).json({ success: false, message: 'Request not found.' });
    }

    // Must be requester or admin
    if (String(request.requesterId) !== String(req.user._id || req.user.id) && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to close this request.' });
    }

    request.status = status;
    if (status === 'Fulfilled') {
      request.unitsFulfilled = request.unitsNeeded;
    }
    await request.save();

    const io = req.app?.get?.('io');
    if (io) {
      io.to('emergency_sos_room').emit('request_status_updated', {
        requestId: request._id || request.id,
        status: request.status
      });
    }

    res.json({
      success: true,
      message: `Blood request marked as ${status}.`,
      request
    });
  } catch (err) {
    next(err);
  }
};
