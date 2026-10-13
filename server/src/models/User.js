import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

/**
 * User Schema - Supports Patient, Doctor, Paramedic, and Admin roles
 */
const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Full name must be at least 2 characters long'],
      maxlength: [100, 'Full name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email address is required'],
      trim: true,
      lowercase: true,
      unique: true,
      index: true,
      match: [
        /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
        'Please enter a valid email address',
      ],
    },
    mobileNumber: {
      type: String,
      required: [true, 'Mobile number is required'],
      trim: true,
      unique: true,
      match: [
        /^[+]?[0-9\s-]{10,15}$/,
        'Please enter a valid mobile number (10 to 15 digits)',
      ],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters long'],
      select: false, // Never return password in queries by default
    },
    role: {
      type: String,
      enum: {
        values: ['patient', 'doctor', 'paramedic', 'admin'],
        message: '{VALUE} is not a valid LifeLink role',
      },
      default: 'patient',
    },

    // Patient-specific fields
    lifeLinkId: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },
    dateOfBirth: {
      type: String,
      trim: true,
    },
    gender: {
      type: String,
      enum: ['Male', 'Female', 'Other', 'Prefer not to say'],
      default: 'Prefer not to say',
    },

    // Doctor-specific fields
    medicalRegistrationNumber: {
      type: String,
      trim: true,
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
    },
    hospitalName: {
      type: String,
      trim: true,
    },
    doctorVerificationStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending', // Doctors must start as pending approval (Requirement 9)
    },
    verificationRejectionReason: {
      type: String,
      trim: true,
      default: '',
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
          },
          reason: {
            type: String,
            default: '',
          },
          timestamp: {
            type: Date,
            default: Date.now,
          },
        },
      ],
      default: [],
    },

    // Paramedic-specific fields
    badgeNumber: {
      type: String,
      trim: true,
      sparse: true,
    },
    paramedicOrganization: {
      type: String,
      trim: true,
    },

    // Identity Verification (Compliance: Prototype demo only — never claim official UIDAI/Aadhaar verification)
    identityVerificationStatus: {
      type: String,
      enum: ['not_started', 'pending_review', 'demo_verified'],
      default: 'not_started',
    },
    isOfficialAadhaarVerified: {
      type: Boolean,
      default: false, // Strictly false: LifeLink has no active UIDAI integration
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
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Pre-save hook: Hash password securely before storing
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) {
    return next();
  }

  // If already a valid bcrypt hash, skip hashing again
  if (/^\$2[abxy]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(this.password)) {
    return next();
  }

  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (err) {
    next(err);
  }
});

// Instance method: Verify candidate password against hashed password
userSchema.methods.comparePassword = async function (candidatePassword) {
  if (!this.password) {
    return false;
  }
  return bcrypt.compare(candidatePassword, this.password);
};

// Instance method: Return safe user representation without sensitive fields
userSchema.methods.toSafeObject = function () {
  const obj = this.toObject ? this.toObject() : { ...this };
  delete obj.password;
  delete obj.__v;
  return obj;
};

export const User = mongoose.models.User || mongoose.model('User', userSchema);
