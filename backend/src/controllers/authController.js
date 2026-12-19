import crypto from 'crypto';
import ApiError from '../utils/ApiError.js';
import User from '../models/User.js';
import CustomerProfile from '../models/CustomerProfile.js';
import Vendor from '../models/Vendor.js';
import VendorListing from '../models/VendorListing.js';
import VendorFunctionMapping from '../models/VendorFunctionMapping.js';
import {
  enforceGroupOnlyRegistration,
  resolveVendorCategories,
} from '../services/vendorPolicyService.js';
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
import logger, { formatErrorDetails } from '../utils/logger.js';

const EMAIL_VERIFY_COOLDOWN_SEC = 60;

async function createAndSendEmailVerification(user, requestId = null) {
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

  logger.info('AUTH', 'OTP generated for email verification', {
    userId: String(user._id),
    email: user.email,
    expiresAt: expiresAt.toISOString(),
    requestId: requestId || undefined,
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
    requestId,
  });

  return {
    dispatched: result.sent,
    status: result.status,
    mode: result.mode,
    messageId: result.providerMessageId,
    error: result.error,
  };
}

/**
 * Controller: registerCustomer
 * Route: POST /api/auth/register
 * Method: POST
 * Description: Registers a new customer account (always forcing CUSTOMER role), creates CustomerProfile, and sends welcome and email verification OTP emails.
 * Access: Public
 * Request Body: name, email, phone, password, confirmPassword, acceptTerms, city (optional)
 * URL Params: None
 * Query Params: None
 * Response: 201 with registration status, requiresEmailVerification, emailVerificationDispatched, and sanitized user object (no session issued until verified).
 */
export async function registerCustomer(req, res, next) {
  try {
    logger.info('AUTH', 'User registration started (CUSTOMER)', {
      requestId: req.requestId,
    });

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

    try {
      await CustomerProfile.create({
        userId: user._id,
        preferredCity: city || 'Orai',
      });
    } catch (profileError) {
      await User.deleteOne({ _id: user._id }).catch((cleanupErr) => {
        logger.error('AUTH', 'Failed to roll back user after CustomerProfile creation error', formatErrorDetails(cleanupErr));
      });
      throw profileError;
    }

    logger.info('AUTH', 'Customer account created', {
      userId: String(user._id),
      email: user.email,
      requestId: req.requestId,
    });

    // Welcome email is non-blocking and isolated so it cannot prevent verification OTP dispatch
    try {
      const welcomeDispatch = await dispatchEmailNotification({
        userId: user._id,
        to: user.email,
        eventType: 'WELCOME',
        templateType: 'WELCOME',
        data: { name: user.name },
        requestId: req.requestId,
      });
      if (!welcomeDispatch.result.sent) {
        logger.warn('EMAIL', 'Welcome email was not accepted by SMTP', {
          email: user.email,
          mode: welcomeDispatch.result.mode,
          error: welcomeDispatch.result.error,
          requestId: req.requestId,
        });
      }
    } catch (error) {
      logger.error(
        'EMAIL',
        'Welcome email dispatch threw an error during registration',
        formatErrorDetails(error, { email: user.email, requestId: req.requestId })
      );
    }

    let emailDispatch = { dispatched: false, status: 'FAILED', mode: 'smtp_error', error: null };
    try {
      emailDispatch = await createAndSendEmailVerification(user, req.requestId);
      logger.info('AUTH', 'Registration verification email dispatch completed', {
        email: user.email,
        dispatched: emailDispatch.dispatched,
        status: emailDispatch.status,
        mode: emailDispatch.mode,
        messageId: emailDispatch.messageId || undefined,
        requestId: req.requestId,
      });
    } catch (error) {
      emailDispatch.error = error?.message || 'Verification email dispatch failed';
      logger.error(
        'EMAIL',
        'Verification email dispatch failed during customer registration',
        formatErrorDetails(error, { email: user.email, requestId: req.requestId })
      );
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
      emailDeliveryStatus: emailDispatch.status,
      emailDeliveryMode: emailDispatch.mode,
      user: safeUser,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: registerVendor
 * Route: POST /api/auth/vendor/register
 * Method: POST
 * Description: Registers a new vendor user and creates a pending Vendor profile (plus optional initial listing and wedding function mappings), then dispatches an email verification OTP.
 * Access: Public
 * Request Body: ownerName, businessName, email, phone, password, confirmPassword, vendorType, description, city, district, state, pincode, primaryCategoryId, subcategoryIds, serviceAreas, serviceDistricts, teamSize, startingPrice, initialListing, weddingFunctionIds, etc.
 * URL Params: None
 * Query Params: None
 * Response: 201 with requiresEmailVerification, emailVerificationDispatched, sanitized user, and pending vendor object.
 */
export async function registerVendor(req, res, next) {
  try {
    logger.info('AUTH', 'Vendor registration started', {
      requestId: req.requestId,
    });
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

    const catInfo = await resolveVendorCategories({
      vendorType: data.vendorType,
      primaryCategoryId: data.primaryCategoryId,
      subcategoryIds: data.subcategoryIds,
    });

    enforceGroupOnlyRegistration({
      isGroupOnly: catInfo.isGroupOnly,
      minTeamSize: catInfo.minTeamSize,
      teamSize: data.teamSize,
      businessName: data.businessName,
      categorySpecificDetails: data.categorySpecificDetails,
      vendorType: catInfo.primaryCat?.name || data.vendorType,
    });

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

    const serviceDistricts = Array.isArray(data.serviceDistricts)
      ? data.serviceDistricts.filter(Boolean)
      : String(data.serviceDistricts || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);

    const portfolio = (data.portfolioUrls || [])
      .filter((u) => isSafeMediaUrl(u))
      .map((u) => ({ type: 'IMAGE', url: u, title: 'Portfolio showcase' }));

    const documents = (data.documentUrls || []).filter((d) => isSafeMediaUrl(d.url));

    const uniqueSlug = `${slugify(data.businessName) || 'vendor'}-${Date.now().toString(36).slice(-5)}`;

    let vendor;
    try {
      vendor = await Vendor.create({
      userId: user._id,
      ownerName: data.ownerName,
      businessName: data.businessName,
      slug: uniqueSlug,
      vendorType: catInfo.primaryCat?.name || data.vendorType,
      primaryCategoryId: catInfo.primaryCat?._id || null,
      subcategoryIds: catInfo.resolvedSubIds,
      additionalCategories: data.additionalCategories || [],
      isGroupOnly: catInfo.isGroupOnly,
      minTeamSize: catInfo.minTeamSize,
      description: data.description,
      businessAddress: data.businessAddress || '',
      city: data.city || 'Orai',
      district: data.district || 'Jalaun',
      state: data.state || 'Uttar Pradesh',
      pincode: data.pincode || '',
      serviceAreas: serviceAreas.length ? serviceAreas : [data.city || 'Orai'],
      serviceDistricts: serviceDistricts.length ? serviceDistricts : [data.district || 'Jalaun'],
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
      status: 'pending',
      approvalStatus: 'PENDING_APPROVAL',
      operationalStatus: 'ACTIVE',
      isVerified: false,
    });
    } catch (vendorError) {
      await User.deleteOne({ _id: user._id }).catch((cleanupErr) => {
        logger.error('AUTH', 'Failed to roll back user after Vendor creation error', formatErrorDetails(cleanupErr));
      });
      throw vendorError;
    }

    // Optional initial listing created in pending state
    let createdListing = null;
    if (data.initialListing && data.initialListing.title) {
      const l = data.initialListing;
      createdListing = await VendorListing.create({
        vendorId: vendor._id,
        userId: user._id,
        title: String(l.title).trim().slice(0, 160),
        slug: `${slugify(l.title) || 'listing'}-${Date.now().toString(36).slice(-5)}`,
        listingType: l.listingType || 'GENERAL',
        venueSubType: l.venueSubType || '',
        categoryId: vendor.primaryCategoryId,
        subcategoryIds: vendor.subcategoryIds,
        description: String(l.description || data.description).slice(0, 3000),
        address: l.address || data.businessAddress || '',
        city: l.city || vendor.city,
        district: l.district || vendor.district,
        state: l.state || vendor.state,
        pincode: l.pincode || vendor.pincode,
        serviceCities: vendor.serviceAreas,
        specifications: l.specifications || { teamSize: vendor.teamSize },
        pricing: {
          startingPrice: Number(l.startingPrice ?? data.startingPrice ?? 0) || 0,
          perPlatePrice: l.perPlatePrice ? Number(l.perPlatePrice) : null,
          rentalPrice: l.rentalPrice ? Number(l.rentalPrice) : null,
          unit: l.unit || data.pricingUnit || 'per event',
          displayLabel: vendor.pricing.displayLabel,
        },
        approvalStatus: 'pending',
        isActive: true,
      });
    }

    if (Array.isArray(data.weddingFunctionIds) && data.weddingFunctionIds.length > 0) {
      for (const fnId of data.weddingFunctionIds) {
        await VendorFunctionMapping.updateOne(
          { vendorId: vendor._id, listingId: createdListing?._id || null, functionId: fnId },
          { $setOnInsert: { isActive: true } },
          { upsert: true }
        ).catch(() => {});
      }
    }

    let emailDispatch = { dispatched: false, status: 'FAILED', mode: 'smtp_error', error: null };
    try {
      emailDispatch = await createAndSendEmailVerification(user, req.requestId);
      logger.info('AUTH', 'Vendor verification email dispatch completed', {
        email: user.email,
        vendorId: String(vendor._id),
        dispatched: emailDispatch.dispatched,
        status: emailDispatch.status,
        mode: emailDispatch.mode,
        messageId: emailDispatch.messageId || undefined,
        requestId: req.requestId,
      });
    } catch (error) {
      emailDispatch.error = error?.message || 'Verification email dispatch failed';
      logger.error(
        'EMAIL',
        'Verification email dispatch failed during vendor registration',
        formatErrorDetails(error, { email: user.email, vendorId: String(vendor._id), requestId: req.requestId })
      );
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
      message: emailDispatch.dispatched
        ? 'Vendor application submitted with Pending Admin Approval status. Please verify your email address before signing in.'
        : 'Vendor application submitted with Pending Admin Approval status. Email verification is required before signing in (SMTP delivery could not be confirmed).',
      emailVerificationDispatched: emailDispatch.dispatched,
      emailDeliveryStatus: emailDispatch.status,
      emailDeliveryMode: emailDispatch.mode,
      user: safeUser,
      vendor: vendor.toJSON(),
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: login
 * Route: POST /api/auth/login
 * Method: POST
 * Description: Authenticates a verified user using email and password, enforces lockout protection, and sets an HTTP-only JWT session cookie.
 * Access: Public
 * Request Body: email (or identifier), password, rememberMe (optional)
 * URL Params: None
 * Query Params: None
 * Response: 200 with success message and sanitized user object (403 EMAIL_NOT_VERIFIED if unverified).
 */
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
      logger.warn('AUTH', 'Login blocked due to lockout', { email, requestId: req.requestId });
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
      logger.warn('AUTH', 'User login failed: account not found', { email, requestId: req.requestId });
      return next(new ApiError(401, 'Invalid email address or password.'));
    }

    if (user.isActive === false || user.accountStatus !== 'ACTIVE') {
      logger.warn('AUTH', 'User login blocked: account inactive/suspended', {
        userId: String(user._id),
        requestId: req.requestId,
      });
      return next(new ApiError(403, 'This account is suspended or deactivated.'));
    }

    const valid = await user.comparePassword(password);
    if (!valid) {
      recordFailedLogin(lockKey);
      logger.warn('AUTH', 'User login failed: invalid credentials', {
        userId: String(user._id),
        requestId: req.requestId,
      });
      return next(new ApiError(401, 'Invalid email address or password.'));
    }

    if (!user.isEmailVerified) {
      clearAuthCookie(res, req);
      logger.warn('AUTH', 'User login blocked: email not verified', {
        userId: String(user._id),
        email: user.email,
        requestId: req.requestId,
      });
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

    logger.info('AUTH', 'User login successful', {
      userId: String(user._id),
      role: user.role,
      method: 'EMAIL_PASSWORD',
      requestId: req.requestId,
    });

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

/**
 * Controller: requestLoginOtp
 * Route: POST /api/auth/request-login-otp
 * Method: POST
 * Description: Issues a 6-digit login OTP for a verified user's mobile number and delivers it via WhatsApp, plus sends a security notice email.
 * Access: Public
 * Request Body: phone
 * URL Params: None
 * Query Params: None
 * Response: 200 with OTP dispatch confirmation and expiresInSeconds.
 */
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
      requestId: req.requestId,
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
        requestId: req.requestId,
      }).catch((err) => {
        logger.warn('EMAIL', 'Failed to send security OTP notice email', formatErrorDetails(err, { requestId: req.requestId }));
      });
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

/**
 * Controller: verifyLoginOtp
 * Route: POST /api/auth/verify-login-otp
 * Method: POST
 * Description: Verifies a WhatsApp mobile login OTP, marks the user's mobile number as verified, and sets an HTTP-only JWT session cookie.
 * Access: Public
 * Request Body: phone, otp, rememberMe (optional)
 * URL Params: None
 * Query Params: None
 * Response: 200 with success message and sanitized user object.
 */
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

    logger.info('AUTH', 'User login successful', {
      userId: String(user._id),
      role: user.role,
      method: 'WHATSAPP_OTP',
      requestId: req.requestId,
    });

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

/**
 * Controller: verifyEmail
 * Route: POST /api/auth/verify-email
 * Method: POST
 * Description: Verifies a user's email address using either a verification link token or an email + 6-digit OTP code.
 * Access: Public
 * Request Body: token OR (email, otp)
 * URL Params: None
 * Query Params: None
 * Response: 200 with verification confirmation and sanitized user object.
 */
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
      logger.warn('AUTH', 'Email verification failed: invalid or used token/code', {
        email: email ? email.trim().toLowerCase() : undefined,
        requestId: req.requestId,
      });
      return next(new ApiError(400, 'Verification link or code is invalid or already used.'));
    }
    if (record.expiresAt.getTime() <= Date.now()) {
      record.isUsed = true;
      await record.save();
      logger.warn('AUTH', 'Email verification failed: token/code expired', {
        userId: String(record.userId),
        requestId: req.requestId,
      });
      return next(new ApiError(400, 'Verification code has expired. Please request a new one.'));
    }
    if (!token && otp) {
      if (record.attemptCount >= record.maxAttempts) {
        record.isUsed = true;
        await record.save();
        return next(new ApiError(429, 'Too many invalid attempts. Please request a new code.'));
      }
      const candidateHash = hashSecretValue(String(otp).trim());
      const bufA = Buffer.from(candidateHash, 'utf8');
      const bufB = Buffer.from(record.otpHash, 'utf8');
      const matches = bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
      if (!matches) {
        record.attemptCount += 1;
        await record.save();
        logger.warn('AUTH', 'Email OTP verification failed: invalid code', {
          email: record.email,
          attemptCount: record.attemptCount,
          requestId: req.requestId,
        });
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

    logger.info('AUTH', 'Email verification successful', {
      userId: String(user._id),
      email: user.email,
      requestId: req.requestId,
    });

    dispatchEmailNotification({
      userId: user._id,
      to: user.email,
      eventType: 'EMAIL_VERIFIED_CONFIRMATION',
      templateType: 'EMAIL_VERIFIED_CONFIRMATION',
      data: { name: user.name },
      requestId: req.requestId,
    }).catch((err) => {
      logger.warn('EMAIL', 'Failed to send email-verified confirmation', formatErrorDetails(err, { requestId: req.requestId }));
    });

    createInAppNotification({
      userId: user._id,
      eventType: 'EMAIL_VERIFIED',
      subject: 'Welcome to Utsava',
      message: 'Your email address is verified. You can now plan celebrations, request quotes, and track milestones.',
      metadata: { link: '/profile' },
    }).catch((err) => {
      logger.warn('NOTIFICATION', 'Failed to create welcome in-app notification', formatErrorDetails(err, { requestId: req.requestId }));
    });

    return res.status(200).json({
      success: true,
      message: 'Email address verified successfully. You can now sign in.',
      user: user.toJSON(),
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: resendEmailVerification
 * Route: POST /api/auth/resend-email-verification
 * Method: POST
 * Description: Regenerates an email verification token and 6-digit OTP and dispatches them via SMTP for an unverified account.
 * Access: Public
 * Request Body: email (optional if authenticated)
 * URL Params: None
 * Query Params: None
 * Response: 200 with dispatched boolean, deliveryStatus, deliveryMode, and status message.
 */
export async function resendEmailVerification(req, res, next) {
  try {
    const email = req.user?.email || req.body?.email;
    if (!isValidEmail(email)) {
      return next(new ApiError(400, 'Please enter a valid email address.'));
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      logger.info('AUTH', 'Resend verification requested for unknown email', {
        email: normalizedEmail,
        requestId: req.requestId,
      });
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

    const dispatch = await createAndSendEmailVerification(user, req.requestId);
    logger.info('AUTH', 'Resend email verification completed', {
      email: user.email,
      dispatched: dispatch.dispatched,
      status: dispatch.status,
      mode: dispatch.mode,
      messageId: dispatch.messageId || undefined,
      requestId: req.requestId,
    });

    return res.status(200).json({
      success: true,
      dispatched: dispatch.dispatched,
      deliveryStatus: dispatch.status,
      deliveryMode: dispatch.mode,
      messageId: dispatch.messageId || undefined,
      message: dispatch.dispatched
        ? 'A new verification code and link have been sent to your email.'
        : dispatch.mode === 'smtp_unconfigured'
        ? 'Verification token generated, but SMTP is not configured on the server.'
        : 'Verification token generated, but SMTP email delivery failed.',
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: forgotPasswordEmail
 * Route: POST /api/auth/forgot-password/email
 * Method: POST
 * Description: Issues a 6-digit password recovery OTP and reset link token for an active user and sends them via SMTP.
 * Access: Public
 * Request Body: email
 * URL Params: None
 * Query Params: None
 * Response: 200 generic success message (prevents email enumeration).
 */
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
      const baseResetUrl = (process.env.PASSWORD_RESET_URL || `${frontendUrl}/reset-password`)
        .trim()
        .replace(/\/$/, '');
      const separator = baseResetUrl.includes('?') ? '&' : '?';
      const resetUrl = `${baseResetUrl}${separator}token=${rawResetToken}`;

      const { result } = await dispatchEmailNotification({
        userId: user._id,
        to: user.email,
        eventType: 'FORGOT_PASSWORD_EMAIL',
        templateType: 'FORGOT_PASSWORD_EMAIL',
        data: { name: user.name, otp, resetUrl },
        requestId: req.requestId,
      });

      logger.info('AUTH', 'Forgot-password email dispatch completed', {
        email: user.email,
        dispatched: result.sent,
        status: result.status,
        mode: result.mode,
        messageId: result.providerMessageId || undefined,
        requestId: req.requestId,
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

/**
 * Controller: forgotPasswordMobile
 * Route: POST /api/auth/forgot-password/mobile
 * Method: POST
 * Description: Issues a password recovery OTP for an active user's mobile number, dispatches it via WhatsApp, and sends an email security notice.
 * Access: Public
 * Request Body: phone
 * URL Params: None
 * Query Params: None
 * Response: 200 generic confirmation message (503 if WhatsApp provider fails).
 */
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
        requestId: req.requestId,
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
          requestId: req.requestId,
        }).catch((err) => {
          logger.warn('EMAIL', 'Failed to send security OTP notice email', formatErrorDetails(err, { requestId: req.requestId }));
        });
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

/**
 * Controller: verifyForgotPasswordOtp
 * Route: POST /api/auth/verify-forgot-password-otp
 * Method: POST
 * Description: Verifies a forgot-password OTP received via EMAIL or WHATSAPP and issues a short-lived password reset token.
 * Access: Public
 * Request Body: channel ('EMAIL' | 'WHATSAPP'), identifier, otp
 * URL Params: None
 * Query Params: None
 * Response: 200 with resetToken and confirmation message.
 */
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

    logger.info('AUTH', 'Forgot-password OTP verified; reset token issued', {
      userId: String(record.userId),
      channel,
      requestId: req.requestId,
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

/**
 * Controller: resetPassword
 * Route: POST /api/auth/reset-password
 * Method: POST
 * Description: Resets a user's password using a valid reset token, invalidates prior JWT sessions, clears cookies, and sends security alerts.
 * Access: Public
 * Request Body: token, password, confirmPassword
 * URL Params: None
 * Query Params: None
 * Response: 200 with password reset confirmation message.
 */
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

    logger.info('AUTH', 'Password reset completed', {
      userId: String(user._id),
      channel: resetDoc.channel,
      requestId: req.requestId,
    });

    await notifyPasswordChanged({
      user,
      changedAt: user.passwordChangedAt.toUTCString(),
      requestId: req.requestId,
    });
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

/**
 * Controller: changePassword
 * Route: POST /api/auth/change-password
 * Method: POST
 * Description: Changes the authenticated user's password after verifying currentPassword, rotates session token, and dispatches security notifications.
 * Access: Private (Authenticated)
 * Request Body: currentPassword, newPassword, confirmNewPassword
 * URL Params: None
 * Query Params: None
 * Response: 200 with confirmation message.
 */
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

    logger.info('AUTH', 'Password changed successfully', {
      userId: String(user._id),
      requestId: req.requestId,
    });

    await notifyPasswordChanged({
      user,
      changedAt: user.passwordChangedAt.toUTCString(),
      requestId: req.requestId,
    });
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

/**
 * Controller: logout
 * Route: POST /api/auth/logout
 * Method: POST
 * Description: Clears the HTTP-only authentication session cookie to sign the user out.
 * Access: Public
 * Request Body: None
 * URL Params: None
 * Query Params: None
 * Response: 200 with sign-out confirmation message.
 */
export async function logout(req, res) {
  clearAuthCookie(res, req);
  logger.info('AUTH', 'User logged out', { requestId: req.requestId });
  return res.status(200).json({
    success: true,
    message: 'You have been signed out.',
  });
}

/**
 * Controller: getMe
 * Route: GET /api/auth/me
 * Method: GET
 * Description: Returns the currently authenticated user along with their linked vendorProfile or customerProfile.
 * Access: Private (Authenticated)
 * Request Body: None
 * URL Params: None
 * Query Params: None
 * Response: 200 with user, vendorProfile, and customerProfile.
 */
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

/**
 * Controller: getBootstrapStatus
 * Route: GET /api/auth/bootstrap-status
 * Method: GET
 * Description: Checks whether an initial ADMIN account exists and whether ADMIN_BOOTSTRAP_PASSCODE is required.
 * Access: Public
 * Request Body: None
 * URL Params: None
 * Query Params: None
 * Response: 200 with adminClaimed and requiresPasscode booleans.
 */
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

/**
 * Controller: claimInitialAdmin
 * Route: POST /api/auth/bootstrap-admin
 * Method: POST
 * Description: Creates the first ADMIN account when none exists, protected by optional ADMIN_BOOTSTRAP_PASSCODE, and locks further bootstrap claims.
 * Access: Public (one-time bootstrap only)
 * Request Body: name, email, phone, password, passcode (if configured)
 * URL Params: None
 * Query Params: None
 * Response: 201 with created ADMIN user object and active session cookie.
 */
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

    logger.info('AUTH', 'Initial administrator account claimed', {
      userId: String(createdAdmin._id),
      email: createdAdmin.email,
      requestId: req.requestId,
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
