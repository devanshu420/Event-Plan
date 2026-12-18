import { apiRequest } from './api';

export const authService = {
  getMe() {
    return apiRequest('/api/auth/me');
  },
  registerCustomer(payload) {
    return apiRequest('/api/auth/register', { method: 'POST', body: payload });
  },
  registerVendor(payload) {
    return apiRequest('/api/auth/vendor/register', { method: 'POST', body: payload });
  },
  loginWithEmail(payload) {
    return apiRequest('/api/auth/login', { method: 'POST', body: payload });
  },
  requestLoginOtp(phone) {
    return apiRequest('/api/auth/request-login-otp', {
      method: 'POST',
      body: { phone },
    });
  },
  verifyLoginOtp(payload) {
    return apiRequest('/api/auth/verify-login-otp', {
      method: 'POST',
      body: payload,
    });
  },
  verifyEmail(payload) {
    return apiRequest('/api/auth/verify-email', {
      method: 'POST',
      body: payload,
    });
  },
  resendEmailVerification(email) {
    return apiRequest('/api/auth/resend-email-verification', {
      method: 'POST',
      body: email ? { email } : {},
    });
  },
  forgotPasswordEmail(email) {
    return apiRequest('/api/auth/forgot-password/email', {
      method: 'POST',
      body: { email },
    });
  },
  forgotPasswordMobile(phone) {
    return apiRequest('/api/auth/forgot-password/mobile', {
      method: 'POST',
      body: { phone },
    });
  },
  verifyForgotPasswordOtp(payload) {
    return apiRequest('/api/auth/verify-forgot-password-otp', {
      method: 'POST',
      body: payload,
    });
  },
  resetPassword(payload) {
    return apiRequest('/api/auth/reset-password', {
      method: 'POST',
      body: payload,
    });
  },
  changePassword(payload) {
    return apiRequest('/api/auth/change-password', {
      method: 'POST',
      body: payload,
    });
  },
  logout() {
    return apiRequest('/api/auth/logout', { method: 'POST' });
  },
  updateProfile(payload) {
    return apiRequest('/api/users/profile', {
      method: 'PATCH',
      body: payload,
    });
  },
  updateProfileImage(profileImage, profileImageFileId = '') {
    return apiRequest('/api/users/profile-image', {
      method: 'PATCH',
      body: { profileImage, profileImageFileId },
    });
  },
  getBootstrapStatus() {
    return apiRequest('/api/auth/bootstrap-status');
  },
  claimInitialAdmin(payload) {
    return apiRequest('/api/auth/bootstrap-admin', {
      method: 'POST',
      body: payload,
    });
  },
};
