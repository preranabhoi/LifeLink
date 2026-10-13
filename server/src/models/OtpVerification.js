
import mongoose from 'mongoose';

const otpVerificationSchema = new mongoose.Schema(
  {
    identifier: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
    },

    role: {
      type: String,
      enum: ['patient', 'doctor', 'paramedic', 'admin'],
      required: true,
    },

    channel: {
      type: String,
      enum: ['email', 'sms'],
      default: 'email',
      required: true,
    },

    purpose: {
      type: String,
      enum: [
        'login',
        'register_patient',
        'register_doctor',
        'register_paramedic',
        'aadhaar_demo',
      ],
      required: true,
    },

    // Store only a cryptographic hash, never the raw OTP.
    otpHash: {
      type: String,
      required: true,
      select: false,
    },

    attempts: {
      type: Number,
      default: 0,
      min: 0,
    },

    maxAttempts: {
      type: Number,
      default: 5,
      min: 1,
      max: 10,
    },

    resendAfter: {
      type: Date,
      required: true,
    },

    expiresAt: {
      type: Date,
      required: true,
      index: { expires: 0 },
    },

    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },

    isVerified: {
      type: Boolean,
      default: false,
    },

    verifiedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    minimize: false,
  }
);

otpVerificationSchema.index({
  identifier: 1,
  purpose: 1,
  createdAt: -1,
});

const OtpVerification =
  mongoose.models.OtpVerification ||
  mongoose.model('OtpVerification', otpVerificationSchema);

export { OtpVerification };
export default OtpVerification;
