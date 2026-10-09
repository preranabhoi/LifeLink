import mongoose from 'mongoose';

/**
 * User Schema - Supports Patient and Doctor profiles for LifeLink
 */
const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      unique: true,
      sparse: true,
    },
    mobileNumber: {
      type: String,
      required: [true, 'Mobile number is required'],
      trim: true,
      unique: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 6,
    },
    role: {
      type: String,
      enum: ['patient', 'doctor', 'paramedic', 'admin'],
      default: 'patient',
    },
    lifeLinkId: {
      type: String,
      unique: true,
      sparse: true,
    },
    dateOfBirth: {
      type: String,
    },
    // Doctor-specific fields
    medicalRegistrationNumber: {
      type: String,
      trim: true,
    },
    specialization: {
      type: String,
      trim: true,
    },
    hospitalName: {
      type: String,
      trim: true,
    },
    // Verification Status (Simulated in future stage - not real Aadhaar integration)
    isVerified: {
      type: Boolean,
      default: false,
    },
    verificationMethod: {
      type: String,
      enum: ['aadhaar_demo', 'pan_demo', 'medical_reg_demo', 'none'],
      default: 'none',
    },
  },
  {
    timestamps: true,
  }
);

export const User = mongoose.models.User || mongoose.model('User', userSchema);
