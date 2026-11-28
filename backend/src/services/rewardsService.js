const { RewardTransaction, DonorProfile, Notification } = require('../models');

const MILESTONE_BADGES = [
  { id: 'first_drop', name: 'First Drop', threshold: 1, icon: '', desc: 'Completed your first voluntary blood donation' },
  { id: 'bronze_lifesaver', name: 'Bronze Benefactor', threshold: 3, icon: '', desc: 'Saved up to 9 lives with 3 voluntary donations' },
  { id: 'silver_guardian', name: 'Silver Guardian', threshold: 5, icon: '', desc: '5 voluntary donations milestone hero' },
  { id: 'gold_champion', name: 'Gold Champion', threshold: 10, icon: '', desc: '10 voluntary donations milestone luminary' },
  { id: 'sos_hero', name: 'Emergency Hero', threshold: 1, icon: '', desc: 'Responded directly to an Emergency SOS broadcast' }
];

class RewardsService {
  async awardPointsForDonation(donorId, donationId, units = 1) {
    const pointsToAdd = units * 100;

    const profile = await DonorProfile.findOne({ userId: donorId });
    if (!profile) return null;

    profile.totalDonations = (profile.totalDonations || 0) + units;
    profile.rewardPoints = (profile.rewardPoints || 0) + pointsToAdd;

    // Check milestone badge unlock
    const currentBadges = profile.badges || [];
    const newBadges = [];

    for (const b of MILESTONE_BADGES) {
      if (b.id !== 'sos_hero' && profile.totalDonations >= b.threshold) {
        if (!currentBadges.some(cb => cb.id === b.id)) {
          currentBadges.push(b);
          newBadges.push(b);
        }
      }
    }
    profile.badges = currentBadges;
    await profile.save();

    // Create transaction log
    await RewardTransaction.create({
      userId: donorId,
      type: 'EARNED',
      points: pointsToAdd,
      reason: `Completed voluntary blood donation (${units} unit)`,
      referenceId: donationId,
      createdAt: new Date().toISOString()
    });

    // Notify user of points and new badges
    for (const nb of newBadges) {
      await Notification.create({
        userId: donorId,
        title: `New Badge Unlocked: ${nb.name}!`,
        message: `Congratulations! You unlocked the '${nb.name}' badge: ${nb.desc}.`,
        type: 'BADGE_EARNED',
        data: { badgeId: nb.id }
      });
    }

    return { profile, pointsAdded: pointsToAdd, newBadges };
  }

  async getLeaderboard(limit = 10) {
    const profiles = await DonorProfile.find({});
    return profiles
      .sort((a, b) => (b.rewardPoints || 0) - (a.rewardPoints || 0))
      .slice(0, limit)
      .map((p, idx) => ({
        rank: idx + 1,
        id: p._id || p.id,
        name: p.name,
        bloodGroup: p.bloodGroup,
        city: p.city,
        totalDonations: p.totalDonations,
        rewardPoints: p.rewardPoints,
        badges: p.badges
      }));
  }
}

module.exports = new RewardsService();
