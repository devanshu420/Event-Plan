import { Router } from 'express';
import {
  changePassword,
  claimInitialAdmin,
  forgotPasswordEmail,
  forgotPasswordMobile,
  getBootstrapStatus,
  getMe,
  login,
  logout,
  registerCustomer,
  registerVendor,
  requestLoginOtp,
  resendEmailVerification,
  resetPassword,
  verifyEmail,
  verifyForgotPasswordOtp,
  verifyLoginOtp,
} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authRateLimiter } from '../middleware/rateLimitMiddleware.js';

const router = Router();

router.post('/register', authRateLimiter, registerCustomer);
router.post('/vendor/register', authRateLimiter, registerVendor);

router.post('/login', authRateLimiter, login);
router.post('/request-login-otp', authRateLimiter, requestLoginOtp);
router.post('/verify-login-otp', authRateLimiter, verifyLoginOtp);

router.post('/forgot-password/email', authRateLimiter, forgotPasswordEmail);
router.post('/forgot-password/mobile', authRateLimiter, forgotPasswordMobile);
router.post('/verify-forgot-password-otp', authRateLimiter, verifyForgotPasswordOtp);
router.post('/reset-password', authRateLimiter, resetPassword);

router.post('/verify-email', authRateLimiter, verifyEmail);
router.post('/resend-email-verification', authRateLimiter, resendEmailVerification);

router.post('/change-password', protect, changePassword);
router.post('/logout', logout);
router.get('/me', protect, getMe);

router.get('/bootstrap-status', getBootstrapStatus);
router.post('/bootstrap-admin', authRateLimiter, claimInitialAdmin);

export default router;
