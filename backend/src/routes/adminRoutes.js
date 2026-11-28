const express = require('express');
const router = express.Router ? express.Router() : {};
const adminController = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');

router.get ? router.get('/stats', protect, authorize('admin'), adminController.getDashboardStats) : null;
router.get ? router.get('/users', protect, authorize('admin'), adminController.getUsers) : null;
router.post ? router.post('/users/send-otp', protect, authorize('admin'), adminController.sendCreateUserOtp) : null;
router.post ? router.post('/users', protect, authorize('admin'), adminController.createUser) : null;
router.put ? router.put('/users/:id', protect, authorize('admin'), adminController.updateUser) : null;
router.delete ? router.delete('/users/:id', protect, authorize('admin'), adminController.deleteUser) : null;
router.put ? router.put('/users/:id/status', protect, authorize('admin'), adminController.updateUserStatus) : null;
router.put ? router.put('/users/:id/verify', protect, authorize('admin'), adminController.verifyUser) : null;
router.get ? router.get('/donors', protect, authorize('admin'), adminController.getDonorProfiles) : null;
router.delete ? router.delete('/donors/:id', protect, authorize('admin'), adminController.deleteDonorProfile) : null;
router.post ? router.post('/donations', protect, authorize('admin'), adminController.recordDonation) : null;
router.delete ? router.delete('/requests/:id', protect, authorize('admin'), adminController.deleteRequest) : null;
router.get ? router.get('/audit-logs', protect, authorize('admin'), adminController.getAuditLogs) : null;

module.exports = router;
