const { BloodRequest, DonorProfile, Notification, User, AuditLog } = require('../models');
const { RBC_COMPATIBILITY, findBestMatches } = require('./matchingEngine');

class EmergencyBroadcastService {
  constructor() {
    this.activeDispatches = new Map(); // requestId -> details
    this.rateLimitMap = new Map();     // requesterId -> lastTimestamp
  }

  canBroadcast(requesterId) {
    const last = this.rateLimitMap.get(requesterId);
    if (!last) return true;
    const cooldownMs = 60 * 1000; // 60 seconds rate limit per requester
    return Date.now() - last > cooldownMs;
  }

  async broadcastSOS(bloodRequest, io = null) {
    const requesterId = bloodRequest.requesterId;
    if (!this.canBroadcast(requesterId)) {
      throw new Error('Please wait at least 60 seconds before initiating another emergency broadcast.');
    }

    this.rateLimitMap.set(requesterId, Date.now());

    // 1. Find all available, compatible donors
    const compatibleGroups = RBC_COMPATIBILITY[bloodRequest.bloodGroup] || [bloodRequest.bloodGroup];
    const candidateProfiles = await DonorProfile.find({
      bloodGroup: { $in: compatibleGroups },
      isAvailable: true
    });

    const requestCoords = bloodRequest.location && bloodRequest.location.coordinates
      ? bloodRequest.location.coordinates
      : [77.6737, 27.4924]; // Default Mathura coordinates

    // 2. Rank candidates using matching engine
    const rankedMatches = findBestMatches(candidateProfiles, requestCoords, bloodRequest.bloodGroup, 30);

    // 3. Update request status to Matching
    bloodRequest.status = 'Matching';
    bloodRequest.matchedDonors = rankedMatches.map(m => ({
      donorId: m.donor.userId || m.donor.id,
      name: m.donor.name,
      bloodGroup: m.donor.bloodGroup,
      distanceKm: m.distanceKm,
      score: m.score,
      reasons: m.reasons
    }));
    await bloodRequest.save();

    // 4. Create in-app notification alerts for matched donors
    for (const match of rankedMatches) {
      await Notification.create({
        userId: match.donor.userId || match.donor.id,
        title: `EMERGENCY SOS: ${bloodRequest.bloodGroup} Blood Needed Immediately!`,
        message: `Urgent request at ${bloodRequest.hospitalName} (${match.distanceKm || 'nearby'} km away). Units needed: ${bloodRequest.unitsNeeded}.`,
        type: 'EMERGENCY_SOS',
        data: {
          requestId: bloodRequest._id || bloodRequest.id,
          hospitalName: bloodRequest.hospitalName,
          bloodGroup: bloodRequest.bloodGroup,
          urgency: bloodRequest.urgencyLevel
        }
      });
    }

    // 5. Emit real-time Socket.IO event if socket server available
    if (io) {
      io.to('emergency_sos_room').emit('new_emergency_sos', {
        request: bloodRequest,
        matchCount: rankedMatches.length,
        timestamp: new Date().toISOString()
      });

      // Target individual donors
      for (const match of rankedMatches) {
        const dId = match.donor.userId || match.donor.id;
        io.to(`user_${dId}`).emit('direct_emergency_alert', {
          request: bloodRequest,
          matchScore: match.score,
          distanceKm: match.distanceKm,
          reasons: match.reasons
        });
      }
    }

    // 6. Log audit entry
    await AuditLog.create({
      action: 'EMERGENCY_SOS_BROADCAST',
      performedBy: requesterId,
      performedByName: bloodRequest.requesterName || 'Requester',
      targetEntity: 'BloodRequest',
      entityId: bloodRequest._id || bloodRequest.id,
      details: {
        bloodGroup: bloodRequest.bloodGroup,
        unitsNeeded: bloodRequest.unitsNeeded,
        hospital: bloodRequest.hospitalName,
        notifiedDonorsCount: rankedMatches.length
      },
      timestamp: new Date().toISOString()
    });

    return {
      request: bloodRequest,
      notifiedDonorsCount: rankedMatches.length,
      topMatches: rankedMatches.slice(0, 5)
    };
  }
}

module.exports = new EmergencyBroadcastService();
