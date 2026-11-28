const { Campaign } = require('../models');

exports.getCampaigns = async (req, res, next) => {
  try {
    const { status, city } = req.query;
    const query = {};
    if (status && status !== 'ALL') query.status = status;
    if (city) query.city = { $regex: city, $options: 'i' };

    const campaigns = await Campaign.find(query);
    res.json({
      success: true,
      count: campaigns.length,
      campaigns
    });
  } catch (err) {
    next(err);
  }
};

exports.getCampaignById = async (req, res, next) => {
  try {
    const campaign = await Campaign.findById(req.params.id);
    if (!campaign) {
      return res.status(404).json({ success: false, message: 'Campaign not found.' });
    }
    res.json({ success: true, campaign });
  } catch (err) {
    next(err);
  }
};

exports.createCampaign = async (req, res, next) => {
  try {
    const { title, description, locationName, address, city = 'New York', startDate, endDate, targetUnits = 200, bannerImage } = req.body;
    if (!title || !description || !locationName || !address || !startDate || !endDate) {
      return res.status(400).json({ success: false, message: 'Please provide all campaign fields.' });
    }

    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const campaign = await Campaign.create({
      title,
      slug,
      description,
      bannerImage: bannerImage || 'https://images.unsplash.com/photo-1615461066841-6116e61058f4?auto=format&fit=crop&w=800&q=80',
      locationName,
      address,
      city,
      startDate,
      endDate,
      targetUnits: parseInt(targetUnits, 10),
      collectedUnits: 0,
      status: 'Active',
      createdBy: req.user._id || req.user.id
    });

    res.status(201).json({
      success: true,
      message: 'Campaign created successfully.',
      campaign
    });
  } catch (err) {
    next(err);
  }
};

exports.updateCampaign = async (req, res, next) => {
  try {
    const campaign = await Campaign.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!campaign) {
      return res.status(404).json({ success: false, message: 'Campaign not found.' });
    }
    res.json({ success: true, message: 'Campaign updated.', campaign });
  } catch (err) {
    next(err);
  }
};

exports.deleteCampaign = async (req, res, next) => {
  try {
    const campaign = await Campaign.findByIdAndDelete(req.params.id);
    if (!campaign) {
      return res.status(404).json({ success: false, message: 'Campaign not found.' });
    }
    res.json({ success: true, message: 'Campaign deleted.' });
  } catch (err) {
    next(err);
  }
};
