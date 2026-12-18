import crypto from 'crypto';
import ApiError from '../utils/ApiError.js';
import User from '../models/User.js';
import CustomerProfile from '../models/CustomerProfile.js';
import Vendor from '../models/Vendor.js';
import EmailVerificationToken from '../models/EmailVerificationToken.js';
import PasswordResetToken from '../models/PasswordResetToken.js';
import {
  clearAuthCookie,
  setAuthCookie,
  signAuthToken,
} from '../utils/generateToken.js';
import {
  isSafeMediaUrl,
  isValidEmail,
  isValidPhone,
  normalizePhone,
  slugify,
} from '../utils/sanitize.js';
import {
  changePasswordSchema,
  customerRegisterSchema,
  emailLoginSchema,
  forgotPasswordEmailSchema,
  forgotPasswordMobileSchema,
  requestLoginOtpSchema,
  resetPasswordSchema,
  validateZod,
  vendorRegisterSchema,
  verifyForgotPasswordOtpSchema,
  verifyLoginOtpSchema,
} from '../validators/authValidators.js';
import {
  generateNumericOtp,
  hashSecretValue,
  issueOtpRecord,
  verifyOtpRecord,
} from '../services/otpService.js';
import {
  createInAppNotification,
  dispatchEmailNotification,
  dispatchWhatsAppNotification,
  notifyPasswordChanged,
} from '../services/notificationService.js';
import { recordAuditLog } from '../services/auditService.js';
import {
  checkLoginLockout,
  clearFailedLogin,
  recordFailedLogin,
} from '../middleware/rateLimitMiddleware.js';

const EMAIL_VERIFY_COOLDOWN_SEC = 60;

async function createAndSendEmailVerification(user) {
  const existing = await EmailVerificationToken.findOne({
    userId: user._id,
    isUsed: false,
  }).sort({ createdAt: -1 });

  if (existing) {
    const elapsed = (Date.now() - new Date(existing.lastSentAt).getTime()) / 1000;
    if (elapsed < EMAIL_VERIFY_COOLDOWN_SEC) {
      throw new ApiError(
        429,
        `Please wait ${Math.ceil(EMAIL_VERIFY_COOLDOWN_SEC - elapsed)} seconds before requesting another verification email.`
      );
    }
    await EmailVerificationToken.updateMany(
      { userId: user._id, isUsed: false },
      { $set: { isUsed: true } }
    );
  }

  const rawToken = crypto.randomBytes(32).toString('hex');
  const otp = generateNumericOtp(6);
  const tokenHash = hashSecretValue(rawToken);
  const otpHash = hashSecretValue(otp);
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000);

  await EmailVerificationToken.create({
    userId: user._id,
    email: user.email,
    tokenHash,
    otpHash,
    expiresAt,
    lastSentAt: new Date(),
  });

  const frontendUrl = (process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/$/, '');
  const verifyUrl = `${frontendUrl}/verify-email?token=${rawToken}&email=${encodeURIComponent(user.email)}`;

  const { result } = await dispatchEmailNotification({
    userId: user._id,
    to: user.email,
    eventType: 'EMAIL_VERIFICATION',
    templateType: 'EMAIL_VERIFICATION',
    data: {
      name: user.name,
      otp,
      verifyUrl,
    },
  });

  return { dispatched: result.sent, error: result.error };
}


export async function registerCustomer(req, res, next) {
  try {
    const parsed = validateZod(customerRegisterSchema, req.body || {});
    if (!parsed.ok) {
      return next(new ApiError(400, parsed.message, parsed.errors));
    }

    const { name, email, phone, password, city } = parsed.data;
    const existing = await User.findOne({ $or: [{ email }, { phone }] });
    if (existing) {
      return next(
        new ApiError(409, 'An account with this email address or mobile number already exists.')
      );
    }

    // Security: Always assign CUSTOMER role on the backend
    const user = await User.create({
      name,
      email,
      phone,
      password,
      role: 'CUSTOMER',
      city: city || 'Orai',
      isEmailVerified: false,
      isMobileVerified: false,
      accountStatus: 'ACTIVE',
    });

    await CustomerProfile.create({
      userId: user._id,
      preferredCity: city || 'Orai',
    });

   let emailDispatch = { dispatched: false };

try {
  console.log('Sending welcome email to:', user.email);

  await dispatchEmailNotification({
    userId: user._id,
    to: user.email,
    eventType: 'WELCOME',
    templateType: 'WELCOME',
    data: { name: user.name },
  });

  console.log('Welcome email dispatch completed');

  console.log('Sending verification email...');

  emailDispatch = await createAndSendEmailVerification(user);

  console.log('Verification email result:', emailDispatch);

} catch (error) {
  console.error('Registration email error:', error);
}

    await recordAuditLog({
      req,
      actorId: user._id,
      actorRole: 'CUSTOMER',
      action: 'CUSTOMER_REGISTERED',
      targetType: 'User',
      targetId: user._id,
    });

    // Security: Do not issue an auth session or cookie until email verification is completed
    clearAuthCookie(res, req);
    const safeUser = user.toJSON();

    return res.status(201).json({
      success: true,
      requiresEmailVerification: true,
      message: emailDispatch.dispatched
        ? 'Account created. Please check your inbox and verify your email before signing in.'
        : 'Account created. Email verification is required before signing in (SMTP delivery could not be confirmed).',
      emailVerificationDispatched: emailDispatch.dispatched,
      user: safeUser,
    });
  } catch (error) {
    return next(error);
  }
}

export async function registerVendor(req, res, next) {
  try {
    const parsed = validateZod(vendorRegisterSchema, req.body || {});
    if (!parsed.ok) {
      return next(new ApiError(400, parsed.message, parsed.errors));
    }

    const data = parsed.data;
    const existing = await User.findOne({ $or: [{ email: data.email }, { phone: data.phone }] });
    if (existing) {
      return next(
        new ApiError(409, 'An account with this email address or mobile number already exists.')
      );
    }

    const user = await User.create({
      name: data.ownerName,
      email: data.email,
      phone: data.phone,
      password: data.password,
      role: 'VENDOR',
      city: data.city || 'Orai',
      isEmailVerified: false,
      isMobileVerified: false,
      accountStatus: 'ACTIVE',
    });

    const serviceAreas = Array.isArray(data.serviceAreas)
      ? data.serviceAreas.filter(Boolean)
      : String(data.serviceAreas || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);

    const portfolio = (data.portfolioUrls || [])
      .filter((u) => isSafeMediaUrl(u))
      .map((u) => ({ type: 'IMAGE', url: u, title: 'Portfolio showcase' }));

    const documents = (data.documentUrls || []).filter((d) => isSafeMediaUrl(d.url));

    const uniqueSlug = `${slugify(data.businessName) || 'vendor'}-${Date.now().toString(36).slice(-5)}`;

    const vendor = await Vendor.create({
      userId: user._id,
      ownerName: data.ownerName,
      businessName: data.businessName,
      slug: uniqueSlug,
      vendorType: data.vendorType,
      additionalCategories: data.additionalCategories || [],
      description: data.description,
      businessAddress: data.businessAddress || '',
      city: data.city || 'Orai',
      serviceAreas: serviceAreas.length ? serviceAreas : [data.city || 'Orai'],
      travelRadiusKm: data.travelRadiusKm || 50,
      experienceYears: data.experienceYears || 0,
      teamSize: data.teamSize || 1,
      categorySpecificDetails: data.categorySpecificDetails || {},
      pricing: {
        startingPrice: data.startingPrice ?? null,
        maxPrice: data.maxPrice ?? null,
        unit: data.pricingUnit || '',
        displayLabel: data.startingPrice
          ? `Indicative from ₹${Number(data.startingPrice).toLocaleString('en-IN')}`
          : 'Custom quote',
        isPriceVerified: false,
      },
      portfolio,
      documents,
      approvalStatus: 'PENDING_APPROVAL',
      operationalStatus: 'ACTIVE',
      isVerified: false,
    });

    let emailDispatch = { dispatched: false };
    try {
      emailDispatch = await createAndSendEmailVerification(user);
    } catch {
      // Non-blocking
    }

    await recordAuditLog({
      req,
      actorId: user._id,
      actorRole: 'VENDOR',
      action: 'VENDOR_REGISTERED',
      targetType: 'Vendor',
      targetId: vendor._id,
      details: { vendorType: vendor.vendorType, approvalStatus: vendor.approvalStatus },
    });

    // Security: Do not issue an auth session or cookie until email verification is completed
    clearAuthCookie(res, req);
    const safeUser = user.toJSON();

    return res.status(201).json({
      success: true,
      requiresEmailVerification: true,
      message:
        'Vendor application submitted with Pending Admin Approval status. Please verify your email address before signing in.',
      emailVerificationDispatched: emailDispatch.dispatched,
      user: safeUser,
      vendor: vendor.toJSON(),
    });
  } catch (error) {
    return next(error);
  }
}

export async function login(req, res, next) {
  try {
    const parsed = validateZod(emailLoginSchema, {
      email: req.body?.email || req.body?.identifier,
      password: req.body?.password,
      rememberMe: req.body?.rememberMe,
    });
    if (!parsed.ok) {
      return next(new ApiError(400, parsed.message, parsed.errors));
    }

    const { email, password, rememberMe } = parsed.data;
    const lockKey = `${req.ip}:${email}`;
    const lockout = checkLoginLockout(lockKey);
    if (lockout.locked) {
      return next(
        new ApiError(
          429,
          `Too many failed sign-in attempts. Please try again in ${lockout.minutes} minute(s).`
        )
      );
    }

    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      recordFailedLogin(lockKey);
      return next(new ApiError(401, 'Invalid email address or password.'));
    }

    if (user.isActive === false || user.accountStatus !== 'ACTIVE') {
      return next(new ApiError(403, 'This account is suspended or deactivated.'));
    }
    if (!user.isEmailVerified) {
      return next(
        new ApiError(
          403,
          'Please verify your email address before signing in with WhatsApp OTP.',
          [],
          'EMAIL_NOT_VERIFIED'
        )
      );
    }

    const valid = await user.comparePassword(password);
    if (!valid) {
      recordFailedLogin(lockKey);
      return next(new ApiError(401, 'Invalid email address or password.'));
    }

    if (!user.isEmailVerified) {
      clearAuthCookie(res, req);
      return next(
        new ApiError(
          403,
          'Please verify your email address before signing in. Check your inbox or request a new verification email.',
          [],
          'EMAIL_NOT_VERIFIED'
        )
      );
    }

    clearFailedLogin(lockKey);
    user.lastLoginAt = new Date();
    await user.save();

    const safeUser = user.toJSON();
    const token = signAuthToken(safeUser, rememberMe);
    setAuthCookie(res, req, token, rememberMe);

    await recordAuditLog({
      req,
      actorId: user._id,
      actorRole: user.role,
      action: 'LOGIN_EMAIL_PASSWORD',
      targetType: 'User',
      targetId: user._id,
    });

    return res.status(200).json({
      success: true,
      message: 'Signed in successfully.',
      user: safeUser,
    });
  } catch (error) {
    return next(error);
  }
}

export async function requestLoginOtp(req, res, next) {
  try {
    const parsed = validateZod(requestLoginOtpSchema, req.body || {});
    if (!parsed.ok) {
      return next(new ApiError(400, parsed.message, parsed.errors));
    }

    const { phone } = parsed.data;
    const user = await User.findOne({ phone });
    if (!user) {
      return next(
        new ApiError(404, 'No active account found with this mobile number. Please register first.')
      );
    }
    if (user.isActive === false || user.accountStatus !== 'ACTIVE') {
      return next(new ApiError(403, 'This account is suspended or deactivated.'));
    }
    if (!user.isEmailVerified) {
      return next(
        new ApiError(
          403,
          'Please verify your email address before signing in with WhatsApp OTP.',
          [],
          'EMAIL_NOT_VERIFIED'
        )
      );
    }

    const { otp } = await issueOtpRecord({
      userId: user._id,
      phone: user.phone,
      purpose: 'MOBILE_LOGIN',
      channel: 'WHATSAPP',
    });

    const { result } = await dispatchWhatsAppNotification({
      userId: user._id,
      phone: user.phone,
      eventType: 'MOBILE_LOGIN_OTP',
      otp,
      metadata: { purpose: 'MOBILE_LOGIN' },
    });

    if (!result.sent) {
      return next(
        new ApiError(
          503,
          `WhatsApp OTP could not be delivered (${result.error || 'provider unavailable'}). Please sign in with email and password or retry later.`
        )
      );
    }

    if (user.email) {
      dispatchEmailNotification({
        userId: user._id,
        to: user.email,
        eventType: 'SECURITY_OTP_NOTICE',
        templateType: 'SECURITY_OTP_NOTICE',
        data: { name: user.name },
      }).catch(() => {});
    }

    return res.status(200).json({
      success: true,
      message: 'A 6-digit login OTP has been sent to your WhatsApp number.',
      expiresInSeconds: 600,
    });
  } catch (error) {
    return next(error);
  }
}

export async function verifyLoginOtp(req, res, next) {
  try {
    const parsed = validateZod(verifyLoginOtpSchema, req.body || {});
    if (!parsed.ok) {
      return next(new ApiError(400, parsed.message, parsed.errors));
    }

    const { phone, otp, rememberMe } = parsed.data;
    const record = await verifyOtpRecord({
      phone,
      otp,
      purpose: 'MOBILE_LOGIN',
    });

    const user = await User.findById(record.userId);
    if (!user || user.isActive === false || user.accountStatus !== 'ACTIVE') {
      return next(new ApiError(403, 'Account is unavailable or suspended.'));
    }
    if (!user.isEmailVerified) {
      clearAuthCookie(res, req);
      return next(
        new ApiError(
          403,
          'Please verify your email address before signing in.',
          [],
          'EMAIL_NOT_VERIFIED'
        )
      );
    }

    // Mobile number is verified ONLY after successful WhatsApp OTP login
    if (!user.isMobileVerified) {
      user.isMobileVerified = true;
      user.mobileVerifiedAt = new Date();
    }
    user.lastLoginAt = new Date();
    await user.save();

    const safeUser = user.toJSON();
    const token = signAuthToken(safeUser, rememberMe);
    setAuthCookie(res, req, token, rememberMe);

    await recordAuditLog({
      req,
      actorId: user._id,
      actorRole: user.role,
      action: 'LOGIN_WHATSAPP_OTP',
      targetType: 'User',
      targetId: user._id,
    });

    return res.status(200).json({
      success: true,
      message: 'Signed in via WhatsApp OTP. Your mobile number is now verified.',
      user: safeUser,
    });
  } catch (error) {
    return next(error);
  }
}

export async function verifyEmail(req, res, next) {
  try {
    const { token, email, otp } = req.body || {};
    let record = null;

    if (token && typeof token === 'string') {
      const tokenHash = hashSecretValue(token.trim());
      record = await EmailVerificationToken.findOne({ tokenHash, isUsed: false }).select(
        '+tokenHash +otpHash'
      );
    } else if (email && otp) {
      if (!isValidEmail(email)) {
        return next(new ApiError(400, 'Please enter a valid email address.'));
      }
      record = await EmailVerificationToken.findOne({
        email: email.trim().toLowerCase(),
        isUsed: false,
      })
        .select('+tokenHash +otpHash')
        .sort({ createdAt: -1 });
    } else {
      return next(new ApiError(400, 'Provide a verification token or your email and 6-digit code.'));
    }

    if (!record) {
      return next(new ApiError(400, 'Verification link or code is invalid or already used.'));
    }
    if (record.expiresAt.getTime() <= Date.now()) {
      record.isUsed = true;
      await record.save();
      return next(new ApiError(400, 'Verification code has expired. Please request a new one.'));
    }
    if (!token && otp) {
      if (record.attemptCount >= record.maxAttempts) {
        record.isUsed = true;
        await record.save();
        return next(new ApiError(429, 'Too many invalid attempts. Please request a new code.'));
      }
      const candidateHash = hashSecretValue(String(otp).trim());
      if (candidateHash !== record.otpHash) {
        record.attemptCount += 1;
        await record.save();
        return next(new ApiError(400, 'Invalid email verification code.'));
      }
    }

    const user = await User.findById(record.userId);
    if (!user) {
      return next(new ApiError(404, 'Account not found.'));
    }

    if (user.isEmailVerified) {
      record.isUsed = true;
      record.usedAt = new Date();
      await record.save();
      return next(new ApiError(400, 'This email address is already verified. Please sign in.'));
    }

    record.isUsed = true;
    record.usedAt = new Date();
    await record.save();

    user.isEmailVerified = true;
    user.emailVerifiedAt = new Date();
    await user.save();

    clearAuthCookie(res, req);

    dispatchEmailNotification({
      userId: user._id,
      to: user.email,
      eventType: 'EMAIL_VERIFIED_CONFIRMATION',
      templateType: 'EMAIL_VERIFIED_CONFIRMATION',
      data: { name: user.name },
    }).catch(() => {});

    createInAppNotification({
      userId: user._id,
      eventType: 'EMAIL_VERIFIED',
      subject: 'Welcome to Utsava',
      message: 'Your email address is verified. You can now plan celebrations, request quotes, and track milestones.',
      metadata: { link: '/profile' },
    }).catch(() => {});

    return res.status(200).json({
      success: true,
      message: 'Email address verified successfully. You can now sign in.',
      user: user.toJSON(),
    });
  } catch (error) {
    return next(error);
  }
}

export async function resendEmailVerification(req, res, next) {
  try {
    const email = req.user?.email || req.body?.email;
    if (!isValidEmail(email)) {
      return next(new ApiError(400, 'Please enter a valid email address.'));
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) {
      return res.status(200).json({
        success: true,
        message: 'If an unverified account exists for that email, a verification message was sent.',
      });
    }
    if (user.isEmailVerified) {
      return res.status(200).json({
        success: true,
        message: 'This email address is already verified.',
      });
    }

    const dispatch = await createAndSendEmailVerification(user);
    return res.status(200).json({
      success: true,
      dispatched: dispatch.dispatched,
      message: dispatch.dispatched
        ? 'A new verification code and link have been sent to your email.'
        : 'Verification token generated, but SMTP email delivery could not be confirmed.',
    });
  } catch (error) {
    return next(error);
  }
}

export async function forgotPasswordEmail(req, res, next) {
  try {
    const parsed = validateZod(forgotPasswordEmailSchema, req.body || {});
    if (!parsed.ok) {
      return next(new ApiError(400, parsed.message, parsed.errors));
    }

    const { email } = parsed.data;
    const user = await User.findOne({ email });

    if (user && user.isActive && user.accountStatus === 'ACTIVE') {
      const { otp } = await issueOtpRecord({
        userId: user._id,
        email: user.email,
        purpose: 'FORGOT_PASSWORD',
        channel: 'EMAIL',
        ttlMinutes: 15,
      });

      const rawResetToken = crypto.randomBytes(32).toString('hex');
      await PasswordResetToken.create({
        userId: user._id,
        channel: 'EMAIL',
        tokenHash: hashSecretValue(rawResetToken),
        expiresAt: new Date(Date.now() + 20 * 60 * 1000),
      });

      const frontendUrl = (process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/$/, '');
      const resetUrl = `${frontendUrl}/reset-password?token=${rawResetToken}`;

      await dispatchEmailNotification({
        userId: user._id,
        to: user.email,
        eventType: 'FORGOT_PASSWORD_EMAIL',
        templateType: 'FORGOT_PASSWORD_EMAIL',
        data: { name: user.name, otp, resetUrl },
      });
    }

    // Generic response prevents email enumeration
    return res.status(200).json({
      success: true,
      message:
        'If an account matches that email address, a password recovery code and link have been sent.',
    });
  } catch (error) {
    return next(error);
  }
}

export async function forgotPasswordMobile(req, res, next) {
  try {
    const parsed = validateZod(forgotPasswordMobileSchema, req.body || {});
    if (!parsed.ok) {
      return next(new ApiError(400, parsed.message, parsed.errors));
    }

    const { phone } = parsed.data;
    const user = await User.findOne({ phone });

    if (user && user.isActive && user.accountStatus === 'ACTIVE') {
      const { otp } = await issueOtpRecord({
        userId: user._id,
        phone: user.phone,
        purpose: 'FORGOT_PASSWORD',
        channel: 'WHATSAPP',
        ttlMinutes: 10,
      });

      const { result } = await dispatchWhatsAppNotification({
        userId: user._id,
        phone: user.phone,
        eventType: 'FORGOT_PASSWORD_OTP',
        otp,
      });

      if (!result.sent) {
        return next(
          new ApiError(
            503,
            `WhatsApp recovery OTP could not be delivered (${result.error || 'provider unavailable'}). Try email recovery instead.`
          )
        );
      }

      if (user.email) {
        dispatchEmailNotification({
          userId: user._id,
          to: user.email,
          eventType: 'SECURITY_OTP_NOTICE',
          templateType: 'SECURITY_OTP_NOTICE',
          data: { name: user.name },
        }).catch(() => {});
      }
    }

    return res.status(200).json({
      success: true,
      message:
        'If an account matches that mobile number, a recovery OTP has been sent via WhatsApp.',
    });
  } catch (error) {
    return next(error);
  }
}

export async function verifyForgotPasswordOtp(req, res, next) {
  try {
    const parsed = validateZod(verifyForgotPasswordOtpSchema, req.body || {});
    if (!parsed.ok) {
      return next(new ApiError(400, parsed.message, parsed.errors));
    }

    const { channel, identifier, otp } = parsed.data;
    const criteria =
      channel === 'EMAIL'
        ? { email: identifier.toLowerCase(), otp, purpose: 'FORGOT_PASSWORD' }
        : { phone: normalizePhone(identifier), otp, purpose: 'FORGOT_PASSWORD' };

    const record = await verifyOtpRecord(criteria);
    const rawResetToken = crypto.randomBytes(32).toString('hex');

    await PasswordResetToken.create({
      userId: record.userId,
      channel,
      tokenHash: hashSecretValue(rawResetToken),
      expiresAt: new Date(Date.now() + 15 * 60 * 1000),
    });

    return res.status(200).json({
      success: true,
      message: 'Verification code confirmed. You may now set a new password.',
      resetToken: rawResetToken,
    });
  } catch (error) {
    return next(error);
  }
}

export async function resetPassword(req, res, next) {
  try {
    const parsed = validateZod(resetPasswordSchema, req.body || {});
    if (!parsed.ok) {
      return next(new ApiError(400, parsed.message, parsed.errors));
    }

    const { token, password } = parsed.data;
    const tokenHash = hashSecretValue(token);

    const resetDoc = await PasswordResetToken.findOne({
      tokenHash,
      isUsed: false,
      expiresAt: { $gt: new Date() },
    }).select('+tokenHash');

    if (!resetDoc) {
      return next(new ApiError(400, 'Password reset token is invalid or has expired.'));
    }

    const user = await User.findById(resetDoc.userId).select('+password');
    if (!user) {
      return next(new ApiError(404, 'Account not found.'));
    }

    user.password = password;
    user.passwordChangedAt = new Date();
    user.tokenVersion = Number(user.tokenVersion || 0) + 1;
    await user.save();

    resetDoc.isUsed = true;
    resetDoc.usedAt = new Date();
    await resetDoc.save();

    clearAuthCookie(res, req);

    await notifyPasswordChanged({ user, changedAt: user.passwordChangedAt.toUTCString() });
    await recordAuditLog({
      req,
      actorId: user._id,
      actorRole: user.role,
      action: 'PASSWORD_RESET_COMPLETED',
      targetType: 'User',
      targetId: user._id,
      details: { channel: resetDoc.channel },
    });

    return res.status(200).json({
      success: true,
      message: 'Your password has been reset and existing sessions were signed out.',
    });
  } catch (error) {
    return next(error);
  }
}

export async function changePassword(req, res, next) {
  try {
    const parsed = validateZod(changePasswordSchema, req.body || {});
    if (!parsed.ok) {
      return next(new ApiError(400, parsed.message, parsed.errors));
    }

    const { currentPassword, newPassword } = parsed.data;
    const user = await User.findById(req.user.id).select('+password');
    if (!user) {
      return next(new ApiError(404, 'Account not found.'));
    }

    const matches = await user.comparePassword(currentPassword);
    if (!matches) {
      return next(new ApiError(401, 'Current password is incorrect.'));
    }

    user.password = newPassword;
    user.passwordChangedAt = new Date();
    user.tokenVersion = Number(user.tokenVersion || 0) + 1;
    await user.save();

    const safeUser = user.toJSON();
    const newToken = signAuthToken(safeUser, true);
    setAuthCookie(res, req, newToken, true);

    await notifyPasswordChanged({ user, changedAt: user.passwordChangedAt.toUTCString() });
    await recordAuditLog({
      req,
      actorId: user._id,
      actorRole: user.role,
      action: 'PASSWORD_CHANGED',
      targetType: 'User',
      targetId: user._id,
    });

    return res.status(200).json({
      success: true,
      message: 'Password updated and security notifications dispatched.',
    });
  } catch (error) {
    return next(error);
  }
}

export async function logout(req, res) {
  clearAuthCookie(res, req);
  return res.status(200).json({
    success: true,
    message: 'You have been signed out.',
  });
}

export async function getMe(req, res, next) {
  try {
    let profile = null;
    if (req.user.role === 'VENDOR') {
      profile = await Vendor.findOne({ userId: req.user.id });
    } else if (req.user.role === 'CUSTOMER') {
      profile = await CustomerProfile.findOne({ userId: req.user.id });
    }
    return res.status(200).json({
      success: true,
      user: req.user,
      vendorProfile: req.user.role === 'VENDOR' ? profile : null,
      customerProfile: req.user.role === 'CUSTOMER' ? profile : null,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getBootstrapStatus(_req, res, next) {
  try {
    const adminCount = await User.countDocuments({ role: 'ADMIN' });
    const envPasscode = Boolean(
      process.env.ADMIN_BOOTSTRAP_PASSCODE && process.env.ADMIN_BOOTSTRAP_PASSCODE.trim()
    );
    return res.status(200).json({
      success: true,
      adminClaimed: adminCount > 0,
      requiresPasscode: envPasscode,
    });
  } catch (error) {
    return next(error);
  }
}

function timingSafeCompare(a, b) {
  const bufA = Buffer.from(String(a || ''), 'utf8');
  const bufB = Buffer.from(String(b || ''), 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function claimInitialAdmin(req, res, next) {
  try {
    const adminCount = await User.countDocuments({ role: 'ADMIN' });
    if (adminCount > 0) {
      return next(
        new ApiError(403, 'Initial administrator setup has already been completed.')
      );
    }

    const configuredPasscode =
      process.env.ADMIN_BOOTSTRAP_PASSCODE && process.env.ADMIN_BOOTSTRAP_PASSCODE.trim();
    const { name, email, phone, password, passcode } = req.body || {};

    if (configuredPasscode && !timingSafeCompare(passcode, configuredPasscode)) {
      return next(new ApiError(403, 'Invalid setup passcode.'));
    }

    if (!name || String(name).trim().length < 2) {
      return next(new ApiError(400, 'Please enter the administrator full name.'));
    }
    if (!isValidEmail(email)) {
      return next(new ApiError(400, 'Please enter a valid email address.'));
    }
    const cleanPhone = normalizePhone(phone);
    if (!isValidPhone(cleanPhone)) {
      return next(new ApiError(400, 'Please enter a valid mobile number with country code.'));
    }

    const existing = await User.findOne({
      $or: [{ email: email.trim().toLowerCase() }, { phone: cleanPhone }],
    });
    if (existing) {
      return next(new ApiError(409, 'An account with this email or mobile already exists.'));
    }

    const createdAdmin = await User.create({
      name: String(name).trim(),
      email: email.trim().toLowerCase(),
      phone: cleanPhone,
      password,
      role: 'ADMIN',
      city: 'Orai',
      isEmailVerified: true,
      emailVerifiedAt: new Date(),
    });

    await recordAuditLog({
      req,
      actorId: createdAdmin._id,
      actorRole: 'ADMIN',
      action: 'INITIAL_ADMIN_CLAIMED',
      targetType: 'User',
      targetId: createdAdmin._id,
    });

    const safeUser = createdAdmin.toJSON();
    const token = signAuthToken(safeUser, true);
    setAuthCookie(res, req, token, true);

    return res.status(201).json({
      success: true,
      message: 'Administrator account created and bootstrap setup locked.',
      user: safeUser,
    });
  } catch (error) {
    return next(error);
  }
}
