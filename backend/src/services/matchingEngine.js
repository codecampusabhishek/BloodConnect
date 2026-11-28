const { calculateHaversineKm } = require('../config/db');

/**
 * Clinically Reviewed Red Blood Cell (RBC) Compatibility Matrix
 * Recipient Blood Group -> Compatible Donor Blood Groups
 */
const RBC_COMPATIBILITY = {
  'O-': ['O-'],
  'O+': ['O-', 'O+'],
  'A-': ['O-', 'A-'],
  'A+': ['O-', 'O+', 'A-', 'A+'],
  'B-': ['O-', 'B-'],
  'B+': ['O-', 'O+', 'B-', 'B+'],
  'AB-': ['O-', 'A-', 'B-', 'AB-'],
  'AB+': ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+']
};

/**
 * Universal Donor & Recipient flags for clinical explanations
 */
function getClinicalBadge(donorGroup, recipientGroup) {
  if (donorGroup === 'O-') return 'Universal RBC Donor';
  if (donorGroup === recipientGroup) return 'Exact Blood Group Match';
  if (recipientGroup === 'AB+') return 'Compatible for AB+ Recipient';
  return 'Clinically Compatible';
}

/**
 * Calculates match score (0 - 100) and generates transparent explanations
 */
function rankDonorCandidate(donor, requestCoords, recipientBloodGroup) {
  let score = 0;
  const reasons = [];

  // 1. Blood Compatibility (35 pts max)
  const compatibleDonors = RBC_COMPATIBILITY[recipientBloodGroup] || [];
  const isExact = donor.bloodGroup === recipientBloodGroup;
  const isCompatible = compatibleDonors.includes(donor.bloodGroup);

  if (!isCompatible) {
    return {
      donor,
      score: 0,
      isCompatible: false,
      reasons: ['Incompatible blood group according to standard clinical RBC criteria']
    };
  }

  if (isExact) {
    score += 35;
    reasons.push(`Exact blood group match (${donor.bloodGroup})`);
  } else {
    score += 28;
    reasons.push(`${getClinicalBadge(donor.bloodGroup, recipientBloodGroup)} (${donor.bloodGroup})`);
  }

  // 2. Proximity & Distance (30 pts max)
  let distanceKm = 999;
  if (donor.location && donor.location.coordinates && requestCoords) {
    const [dLng, dLat] = donor.location.coordinates;
    const [rLng, rLat] = requestCoords;
    distanceKm = Math.round(calculateHaversineKm(dLng, dLat, rLng, rLat) * 10) / 10;

    if (distanceKm <= 5) {
      score += 30;
      reasons.push(`Immediate vicinity (${distanceKm} km away)`);
    } else if (distanceKm <= 15) {
      score += 24;
      reasons.push(`Nearby community (${distanceKm} km away)`);
    } else if (distanceKm <= 35) {
      score += 16;
      reasons.push(`Within metro radius (${distanceKm} km away)`);
    } else {
      score += 8;
      reasons.push(`Extended distance (${distanceKm} km away)`);
    }
  } else {
    score += 15;
    reasons.push('Location approximate');
  }

  // 3. Current Availability (15 pts max)
  if (donor.isAvailable) {
    score += 15;
    reasons.push('Currently marked available for emergency response');
  } else {
    reasons.push('Donor currently resting or marked away');
  }

  // 4. Clinical Eligibility Window (10 pts max)
  // 56-day clinical interval check
  const now = new Date();
  let isEligible = true;
  if (donor.nextEligibleDate) {
    const nextDate = new Date(donor.nextEligibleDate);
    if (nextDate > now) {
      isEligible = false;
      const daysLeft = Math.ceil((nextDate - now) / (1000 * 60 * 60 * 24));
      reasons.push(`Eligible in ${daysLeft} days (WHO 56-day donation interval)`);
    } else {
      score += 10;
      reasons.push('Clinically eligible to donate today');
    }
  } else {
    score += 10;
    reasons.push('Cleared for voluntary donation');
  }

  // 5. Verification Status (5 pts max)
  if (donor.isVerified) {
    score += 5;
    reasons.push('Verified donor identity');
  }

  // 6. Response Reliability (5 pts max)
  const rate = donor.responseRate || 0.9;
  const ratePts = Math.round(rate * 5);
  score += ratePts;
  if (rate >= 0.9) {
    reasons.push(`High emergency response rate (${Math.round(rate * 100)}%)`);
  }

  return {
    donor,
    score: Math.min(100, Math.max(0, score)),
    distanceKm: distanceKm === 999 ? null : distanceKm,
    isCompatible: true,
    isEligible,
    reasons
  };
}

function findBestMatches(donors, requestCoords, recipientBloodGroup, maxResults = 20) {
  const ranked = donors
    .map(donor => rankDonorCandidate(donor, requestCoords, recipientBloodGroup))
    .filter(res => res.isCompatible)
    .sort((a, b) => b.score - a.score);

  return ranked.slice(0, maxResults);
}

module.exports = {
  RBC_COMPATIBILITY,
  getClinicalBadge,
  rankDonorCandidate,
  findBestMatches
};
