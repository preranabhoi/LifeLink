
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const ROLES = ['patient', 'doctor', 'paramedic', 'admin'];

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Full name must contain at least 2 characters'],
      maxlength: [100, 'Full name cannot exceed 100 characters'],
    },

    email: {
      type: String,
      required: [true, 'Email address is required'],
      trim: true,
      lowercase: true,
      unique: true,
      match: [
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        'Please enter a valid email address',
      ],
    },

    mobileNumber: {
      type: String,
      required: [true, 'Mobile number is required'],
      trim: true,
      unique: true,
      validate: {
        validator(value) {
          return /^\+?[0-9\s-]{10,18}$/.test(value);
        },
        message: 'Please enter a valid mobile number',
      },
    },

    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must contain at least 8 characters'],
      select: false,
    },

    role: {
      type: String,
      enum: ROLES,
      default: 'patient',
      required: true,
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    // Patient
    lifeLinkId: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },

    dateOfBirth: {
      type: String,
      trim: true,
      default: '',
    },

    gender: {
      type: String,
      enum: ['Male', 'Female', 'Other', 'Prefer not to say'],
      default: 'Prefer not to say',
    },

    // Doctor
    medicalRegistrationNumber: {
      type: String,
      trim: true,
      unique: true,
      sparse: true,
    },

    stateMedicalCouncil: {
      type: String,
      trim: true,
      default: '',
    },

    specialization: {
      type: String,
      trim: true,
      default: '',
    },

    hospitalName: {
      type: String,
      trim: true,
      default: '',
    },

    doctorVerificationStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },

    verificationRejectionReason: {
      type: String,
      trim: true,
      default: '',
      maxlength: 500,
    },

    verifiedAt: {
      type: Date,
      default: null,
    },

    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },

    verificationAuditTrail: {
      type: [
        {
          action: {
            type: String,
            enum: ['submitted', 'approved', 'rejected'],
            required: true,
          },
          status: {
            type: String,
            enum: ['pending', 'approved', 'rejected'],
            required: true,
          },
          changedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            default: null,
          },
          changedByName: {
            type: String,
            default: 'System',
            maxlength: 100,
          },
          reason: {
            type: String,
            default: '',
            maxlength: 500,
          },
          timestamp: {
            type: Date,
            default: Date.now,
          },
        },
      ],
      default: [],
    },

    // Paramedic
    badgeNumber: {
      type: String,
      trim: true,
      default: '',
    },

    paramedicOrganization: {
      type: String,
      trim: true,
      default: '',
    },

    // Demo identity verification only — no official Aadhaar integration.
    identityVerificationStatus: {
      type: String,
      enum: ['not_started', 'pending_review', 'demo_verified'],
      default: 'not_started',
    },

    isOfficialAadhaarVerified: {
      type: Boolean,
      default: false,
      immutable: true,
    },

    identityVerificationDisclaimer: {
      type: String,
      default: 'Demo verification only — not verified by UIDAI.',
    },

    demoVerificationCompletedAt: {
      type: Date,
      default: null,
    },

    isIdentityVerified: {
      type: Boolean,
      default: false,
    },

    verificationMethod: {
      type: String,
      enum: ['none', 'demo_simulation'],
      default: 'none',
    },

    consentGiven: {
      type: Boolean,
      default: false,
    },

    consentTimestamp: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    minimize: false,
    toJSON: {
      transform(_doc, ret) {
        delete ret.password;
        delete ret.__v;
        return ret;
      },
    },
  }
);

userSchema.pre('save', async function () {
  if (!this.medicalRegistrationNumber || this.role !== 'doctor') {
    this.medicalRegistrationNumber = undefined;
  }

  if (!this.isModified('password')) return;

  if (this.$locals?.passwordAlreadyHashed) {
    this.$locals.passwordAlreadyHashed = false;
    return;
  }

  this.password = await bcrypt.hash(this.password, 12);
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  if (!this.password || typeof candidatePassword !== 'string') {
    return false;
  }

  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.toSafeObject = function () {
  const obj = this.toObject();
  delete obj.password;
  delete obj.__v;
  return obj;
};

export const User =
  mongoose.models.User || mongoose.model('User', userSchema);

export default User;
