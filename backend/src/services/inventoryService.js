const { BloodInventory, Hospital, AuditLog } = require('../models');

class InventoryService {
  async getHospitalInventory(hospitalId) {
    return BloodInventory.find({ hospitalId });
  }

  async updateStock(hospitalId, bloodGroup, unitsAvailable, componentType = 'Whole Blood', staffUserId = 'system') {
    let status = 'Available';
    if (unitsAvailable <= 3) {
      status = 'Critical Shortage';
    } else if (unitsAvailable <= 10) {
      status = 'Low Stock';
    }

    let record = await BloodInventory.findOne({ hospitalId, bloodGroup, componentType });
    if (record) {
      record.unitsAvailable = unitsAvailable;
      record.status = status;
      record.lastUpdated = new Date().toISOString();
      await record.save();
    } else {
      const hospital = await Hospital.findById(hospitalId);
      record = await BloodInventory.create({
        hospitalId,
        hospitalName: hospital ? hospital.name : 'Licensed Blood Center',
        bloodGroup,
        unitsAvailable,
        componentType,
        status,
        lastUpdated: new Date().toISOString()
      });
    }

    // Audit log
    await AuditLog.create({
      action: 'INVENTORY_STOCK_UPDATE',
      performedBy: staffUserId,
      targetEntity: 'BloodInventory',
      entityId: record._id || record.id,
      details: { hospitalId, bloodGroup, unitsAvailable, status },
      timestamp: new Date().toISOString()
    });

    return record;
  }

  async getAllInventoriesGrouped() {
    const inventories = await BloodInventory.find({});
    const hospitals = await Hospital.find({});

    const hospitalMap = {};
    for (const h of hospitals) {
      hospitalMap[h._id || h.id] = {
        hospital: h,
        stocks: {}
      };
    }

    for (const inv of inventories) {
      if (hospitalMap[inv.hospitalId]) {
        hospitalMap[inv.hospitalId].stocks[inv.bloodGroup] = inv;
      }
    }

    return Object.values(hospitalMap);
  }
}

module.exports = new InventoryService();
