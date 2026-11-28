const rewardsService = require('../services/rewardsService');
const { DonorProfile, RewardTransaction } = require('../models');

exports.getLeaderboard = async (req, res, next) => {
  try {
    const top = await rewardsService.getLeaderboard(15);
    res.json({
      success: true,
      leaderboard: top
    });
  } catch (err) {
    next(err);
  }
};

exports.getMyRewards = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const profile = await DonorProfile.findOne({ userId });
    const transactions = await RewardTransaction.find({ userId });

    res.json({
      success: true,
      points: profile ? profile.rewardPoints : 0,
      badges: profile ? profile.badges : [],
      totalDonations: profile ? profile.totalDonations : 0,
      transactions: transactions.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    });
  } catch (err) {
    next(err);
  }
};
