
import mongoose from 'mongoose';
import crypto from 'node:crypto';

const labReportSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    date: {
      type: String,
      trim: true,
      default: () => new Date().toISOString().slice(0, 10),
    },
    hospital: {
      type: String,
      trim: true,
      default: '',
      maxlength: 120,
    },
    status: {
      type: String,
      enum: ['Normal', 'Abnormal', 'Pending Review', 'Critical'],
      default: 'Pending Review',
    },
    notes: {
      type: String,
      trim: true,
      default: '',
      maxlength: 500,
    },
    isPlaceholderDemo: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

const auditLogSchema = new mongoose.Schema(
  {
    accessorName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    accessorRole: {
      type: String,
      required: true,
      trim: true,
      maxlength: 40,
    },
    accessorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    organization: {
      type: String,
      trim: true,
      default: '',
      maxlength: 120,
    },
    accessType: {
      type: String,
      enum: ['ACCESS GRANTED', 'LIMITED ACCESS', 'ACCESS DENIED'],
      required: true,
    },
    accessLevel: {
      type: String,
      default: 'Emergency Summary',
      maxlength: 100,
    },
    reason: {
      type: String,
      default: 'Emergency QR Scan',
      maxlength: 250,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: false }
);

const emergencyProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },

    bloodGroup: {
      type: String,
      enum: [
        'A+ Positive', 'A- Negative',
        'B+ Positive', 'B- Negative',
        'AB+ Positive', 'AB- Negative',
        'O+ Positive', 'O- Negative',
        'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-',
        'Unknown',
      ],
      default: 'Unknown',
    },

    bloodGroupShort: {
      type: String,
      default: 'Unknown',
      trim: true,
    },

    allergies: {
      type: [{ type: String, trim: true, maxlength: 80 }],
      default: [],
    },

    medicalHistory: {
      type: [{ type: String, trim: true, maxlength: 100 }],
      default: [],
    },

    majorConditions: {
      type: [{ type: String, trim: true, maxlength: 100 }],
      default: [],
    },

    currentMedications: {
      type: [{ type: String, trim: true, maxlength: 150 }],
      default: [],
    },

    surgicalHistory: {
      type: [{ type: String, trim: true, maxlength: 150 }],
      default: [],
    },

    emergencyContact: {
      name: { type: String, trim: true, default: '', maxlength: 100 },
      relationship: {
        type: String,
        trim: true,
        default: 'Emergency Contact',
        maxlength: 60,
      },
      phone: { type: String, trim: true, default: '', maxlength: 25 },
      alternatePhone: {
        type: String,
        trim: true,
        default: '',
        maxlength: 25,
      },
    },

    fundingContact: {
      provider: { type: String, trim: true, default: '', maxlength: 100 },
      policyNumber: { type: String, trim: true, default: '', maxlength: 80 },
      coverageType: {
        type: String,
        trim: true,
        default: 'Emergency Medical Cover',
        maxlength: 100,
      },
      tpaHelpdesk: { type: String, trim: true, default: '', maxlength: 30 },
      emergencyFundingApproved: { type: Boolean, default: false },
    },

    labReports: {
      type: [labReportSchema],
      default: [],
    },

    auditTrail: {
      type: [auditLogSchema],
      default: [],
    },

    // QR contains a URL/token only, never medical details.
    qrToken: {
      type: String,
      unique: true,
      sparse: true,
      select: false,
    },

    qrStatus: {
      type: String,
      enum: ['active', 'revoked', 'inactive'],
      default: 'inactive',
    },

    qrLastGeneratedAt: {
      type: Date,
      default: null,
    },

    qrRevokedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    minimize: false,
  }
);

export const generateSecureQRToken = () =>
  `LLQR_${crypto.randomBytes(32).toString('hex')}`;

emergencyProfileSchema.pre('save', function () {
  if (!this.bloodGroup || this.bloodGroup === 'Unknown') {
    this.bloodGroupShort = 'Unknown';
  } else {
    this.bloodGroupShort = this.bloodGroup.split(' ')[0];
  }
});

export const EmergencyProfile =
  mongoose.models.EmergencyProfile ||
  mongoose.model('EmergencyProfile', emergencyProfileSchema);

export default EmergencyProfile;
