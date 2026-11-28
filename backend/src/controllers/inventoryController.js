const inventoryService = require('../services/inventoryService');
const { Hospital, BloodInventory } = require('../models');

exports.getInventories = async (req, res, next) => {
  try {
    const grouped = await inventoryService.getAllInventoriesGrouped();
    res.json({
      success: true,
      count: grouped.length,
      bloodBanks: grouped
    });
  } catch (err) {
    next(err);
  }
};

exports.updateInventory = async (req, res, next) => {
  try {
    const { hospitalId, bloodGroup, unitsAvailable, componentType } = req.body;
    if (!hospitalId || !bloodGroup || unitsAvailable === undefined) {
      return res.status(400).json({ success: false, message: 'Please provide hospitalId, bloodGroup, and unitsAvailable.' });
    }

    const record = await inventoryService.updateStock(
      hospitalId,
      bloodGroup,
      parseInt(unitsAvailable, 10),
      componentType || 'Whole Blood',
      req.user._id || req.user.id
    );

    res.json({
      success: true,
      message: 'Blood inventory stock updated successfully.',
      inventory: record
    });
  } catch (err) {
    next(err);
  }
};

exports.getHospitalInventory = async (req, res, next) => {
  try {
    const { hospitalId } = req.params;
    const items = await BloodInventory.find({ hospitalId });
    const hospital = await Hospital.findById(hospitalId);

    res.json({
      success: true,
      hospital,
      stocks: items
    });
  } catch (err) {
    next(err);
  }
};
