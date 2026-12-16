import mongoose from 'mongoose';

export const OTP_PURPOSES = ['MOBILE_LOGIN', 'FORGOT_PASSWORD', 'EMAIL_VERIFICATION'];
export const OTP_CHANNELS = ['WHATSAPP', 'EMAIL'];

const otpRecordSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    phone: {
      type: String,
      default: '',
      trim: true,
      index: true,
    },
    email: {
      type: String,
      default: '',
      lowercase: true,
      trim: true,
      index: true,
    },
    otpHash: {
      type: String,
      required: true,
      select: false,
    },
    purpose: {
      type: String,
      enum: OTP_PURPOSES,
      required: true,
      index: true,
    },
    channel: {
      type: String,
      enum: OTP_CHANNELS,
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: { expireAfterSeconds: 0 },
    },
    attemptCount: {
      type: Number,
      default: 0,
    },
    maxAttempts: {
      type: Number,
      default: 5,
    },
    resendCount: {
      type: Number,
      default: 0,
    },
    lastSentAt: {
      type: Date,
      default: Date.now,
    },
    isUsed: {
      type: Boolean,
      default: false,
      index: true,
    },
    usedAt: {
      type: Date,
      default: null,
    },
    verifiedTokenHash: {
      type: String,
      default: null,
      select: false,
    },
  },
  {
    timestamps: true,
  }
);

otpRecordSchema.index({ phone: 1, purpose: 1, isUsed: 1 });
otpRecordSchema.index({ email: 1, purpose: 1, isUsed: 1 });

export const OtpRecord =
  mongoose.models.OtpRecord || mongoose.model('OtpRecord', otpRecordSchema);
export default OtpRecord;
