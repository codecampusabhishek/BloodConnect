const Newsletter = require('../models/Newsletter');

exports.subscribe = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email || !email.includes('@')) {
      return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
    }

    const normalized = email.toLowerCase();
    const existing = await Newsletter.findOne({ email: normalized });
    if (existing) {
      return res.json({ success: true, message: 'You are already subscribed to the BloodConnect humanitarian newsletter.' });
    }

    await Newsletter.create({ email: normalized, subscribedAt: new Date().toISOString() });

    res.json({
      success: true,
      message: 'Thank you for subscribing to BloodConnect news and community alerts.'
    });
  } catch (err) {
    next(err);
  }
};
