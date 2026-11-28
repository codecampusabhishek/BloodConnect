const express = require('express');
const router = express.Router ? express.Router() : {};
const inventoryController = require('../controllers/inventoryController');
const { protect, authorize } = require('../middleware/auth');

router.get ? router.get('/', inventoryController.getInventories) : null;
router.put ? router.put('/stock', protect, authorize('hospital_staff', 'admin'), inventoryController.updateStock || inventoryController.updateInventory) : null;
router.get ? router.get('/hospital/:hospitalId', inventoryController.getHospitalInventory) : null;

module.exports = router;
