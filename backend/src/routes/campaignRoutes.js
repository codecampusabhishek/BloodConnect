const express = require('express');
const router = express.Router ? express.Router() : {};
const campaignController = require('../controllers/campaignController');
const { protect, authorize } = require('../middleware/auth');

router.get ? router.get('/', campaignController.getCampaigns) : null;
router.get ? router.get('/:id', campaignController.getCampaignById) : null;
router.post ? router.post('/', protect, authorize('admin'), campaignController.createCampaign) : null;
router.put ? router.put('/:id', protect, authorize('admin'), campaignController.updateCampaign) : null;
router.delete ? router.delete('/:id', protect, authorize('admin'), campaignController.deleteCampaign) : null;

module.exports = router;
