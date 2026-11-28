const express = require('express');
const router = express.Router ? express.Router() : {};
const authController = require('../controllers/authController');
const { protect, protectPendingOrVerified } = require('../middleware/auth');
const rateLimiter = require('../middleware/rateLimiter');

const otpVerifyLimiter = rateLimiter({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.OTP_ROUTE_MAX_ATTEMPTS || (process.env.NODE_ENV === 'test' ? 200 : 20)),
  message: 'Too many OTP verification attempts from this IP. Please try again in 15 minutes.'
});

const otpResendLimiter = rateLimiter({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.OTP_ROUTE_MAX_RESENDS || (process.env.NODE_ENV === 'test' ? 200 : 10)),
  message: 'Too many OTP resend requests. Please wait before requesting another code.'
});

router.post ? router.post('/register', authController.register) : null;
router.post ? router.post('/login', authController.login) : null;
router.post ? router.post('/forgot-password', otpResendLimiter, authController.forgotPassword) : null;
router.post ? router.post('/reset-password', otpVerifyLimiter, authController.resetPassword) : null;
router.get ? router.get('/me', protectPendingOrVerified, authController.getMe) : null;
router.put ? router.put('/profile', protect, authController.updateProfile) : null;
router.put ? router.put('/password', protect, authController.changePassword) : null;
router.post ? router.post('/verification/email/send', protectPendingOrVerified, otpResendLimiter, authController.sendEmailVerification) : null;
router.post ? router.post('/verification/email/confirm', protectPendingOrVerified, otpVerifyLimiter, authController.verifyEmail) : null;

router.delete ? router.delete('/account', protectPendingOrVerified, authController.deleteAccount) : null;

module.exports = router;
