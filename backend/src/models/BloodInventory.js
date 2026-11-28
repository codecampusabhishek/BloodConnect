const { createModel } = require('../config/db');

const BloodInventory = createModel('BloodInventory', {
  hospitalId: { type: String, required: true, ref: 'Hospital' },
  hospitalName: { type: String, required: true },
  bloodGroup: { type: String, required: true, enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] },
  unitsAvailable: { type: Number, default: 0 },
  componentType: { type: String, default: 'Whole Blood' },
  status: { type: String, enum: ['Available', 'Low Stock', 'Critical Shortage'], default: 'Available' },
  lastUpdated: { type: String, required: true },
  shelfLifeDays: { type: Number, default: 35 },
  storageTempCelsius: { type: String, default: '2°C to 6°C' }
});

module.exports = BloodInventory;
