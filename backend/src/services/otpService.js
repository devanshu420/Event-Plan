import crypto from 'crypto';
import OtpRecord from '../models/OtpRecord.js';
import ApiError from '../utils/ApiError.js';
import { getJwtSecret } from '../utils/generateToken.js';
import logger from '../utils/logger.js';

const OTP_TTL_MINUTES = 10;
const RESEND_COOLDOWN_SECONDS = 60;
const MAX_RESENDS_PER_WINDOW = 5;

export function hashSecretValue(raw) {
  return crypto
    .createHmac('sha256', getJwtSecret())
    .update(String(raw))
    .digest('hex');
}

export function generateNumericOtp(digits = 6) {
  const min = 10 ** (digits - 1);
  const max = 10 ** digits;
  return String(crypto.randomInt(min, max));
}

export async function issueOtpRecord({
  userId = null,
  phone = '',
  email = '',
  purpose,
  channel,
  ttlMinutes = OTP_TTL_MINUTES,
}) {
  const filter = { purpose, isUsed: false };
  if (phone) filter.phone = phone;
  if (email) filter.email = email.toLowerCase();

  const existing = await OtpRecord.findOne(filter).sort({ createdAt: -1 });
  let resendCount = 0;

  if (existing) {
    const elapsedSec = (Date.now() - new Date(existing.lastSentAt).getTime()) / 1000;
    if (elapsedSec < RESEND_COOLDOWN_SECONDS) {
      const waitSec = Math.ceil(RESEND_COOLDOWN_SECONDS - elapsedSec);
      throw new ApiError(
        429,
        `Please wait ${waitSec} seconds before requesting another verification code.`
      );
    }
    if (existing.resendCount >= MAX_RESENDS_PER_WINDOW) {
      throw new ApiError(
        429,
        'Maximum verification code resend limit reached. Please try again later.'
      );
    }
    resendCount = existing.resendCount + 1;
    await OtpRecord.updateMany(filter, { $set: { isUsed: true } });
  }

  const otp = generateNumericOtp(6);
  const otpHash = hashSecretValue(otp);
  const expiresAt = new Date(Date.now() + ttlMinutes * 60 * 1000);

  const record = await OtpRecord.create({
    userId,
    phone,
    email: email ? email.toLowerCase() : '',
    otpHash,
    purpose,
    channel,
    expiresAt,
    resendCount,
    lastSentAt: new Date(),
  });

  logger.info('AUTH', 'OTP generated', {
    purpose,
    channel,
    userId: userId ? String(userId) : undefined,
    email: email ? email.toLowerCase() : undefined,
    resendCount,
    expiresAt: expiresAt.toISOString(),
  });

  return { otp, record, expiresAt };
}

export async function verifyOtpRecord({ phone = '', email = '', otp, purpose }) {
  const query = { purpose, isUsed: false };
  if (phone) query.phone = phone;
  if (email) query.email = email.toLowerCase();

  const record = await OtpRecord.findOne(query)
    .select('+otpHash')
    .sort({ createdAt: -1 });

  if (!record) {
    throw new ApiError(400, 'No active verification code found. Please request a new code.');
  }

  if (record.expiresAt.getTime() <= Date.now()) {
    record.isUsed = true;
    await record.save();
    throw new ApiError(400, 'This verification code has expired. Please request a new one.');
  }

  if (record.attemptCount >= record.maxAttempts) {
    record.isUsed = true;
    await record.save();
    throw new ApiError(
      429,
      'Too many incorrect verification attempts. Please request a new verification code.'
    );
  }

  const candidateHash = hashSecretValue(String(otp || '').trim());
  const bufA = Buffer.from(record.otpHash, 'utf8');
  const bufB = Buffer.from(candidateHash, 'utf8');
  const matches = bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);

  if (!matches) {
    record.attemptCount += 1;
    if (record.attemptCount >= record.maxAttempts) {
      record.isUsed = true;
    }
    await record.save();
    const remaining = Math.max(0, record.maxAttempts - record.attemptCount);
    logger.warn('AUTH', 'OTP verification failed: invalid code', {
      purpose,
      email: email ? email.toLowerCase() : undefined,
      attemptCount: record.attemptCount,
      remaining,
    });
    throw new ApiError(
      400,
      remaining > 0
        ? `Invalid verification code. ${remaining} attempt(s) remaining.`
        : 'Maximum attempts exceeded. Please request a new verification code.'
    );
  }

  record.isUsed = true;
  record.usedAt = new Date();
  await record.save();

  logger.info('AUTH', 'OTP verification successful', {
    purpose,
    userId: record.userId ? String(record.userId) : undefined,
    email: email ? email.toLowerCase() : undefined,
  });

  return record;
}
