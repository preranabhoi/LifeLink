import mongoose from 'mongoose';

/**
 * OTP Verification Schema
 * Securely stores hashed OTP records with strict expiration, attempt tracking, and resend cooldowns.
 */
const otpVerificationSchema = new mongoose.Schema(
  {
    identifier: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    role: {
      type: String,
      enum: ['patient', 'doctor', 'paramedic', 'admin'],
      default: 'patient',
    },
    channel: {
      type: String,
      enum: ['sms', 'email'],
      default: 'sms',
    },
    purpose: {
      type: String,
      enum: ['login', 'register_patient', 'register_doctor', 'register_paramedic', 'aadhaar_demo'],
      required: true,
      index: true,
    },
    otpHash: {
      type: String,
      required: true,
    },
    attempts: {
      type: Number,
      default: 0,
    },
    maxAttempts: {
      type: Number,
      default: 3,
    },
    resendAfter: {
      type: Date,
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: { expires: 0 }, // MongoDB TTL auto-cleanup when expired
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

export const OtpVerification =
  mongoose.models.OtpVerification ||
  mongoose.model('OtpVerification', otpVerificationSchema);
export default OtpVerification;
