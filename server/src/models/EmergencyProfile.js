import mongoose from 'mongoose';

/**
 * Lab Report Schema (Structured Metadata Placeholder - Safe against unrestricted uploads)
 */
const labReportSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Report name is required'],
      trim: true,
      maxlength: [120, 'Report name cannot exceed 120 characters'],
    },
    date: {
      type: String,
      trim: true,
      default: () => new Date().toISOString().split('T')[0],
    },
    hospital: {
      type: String,
      trim: true,
      default: 'Verified Diagnostic Lab',
    },
    status: {
      type: String,
      enum: ['Normal', 'Abnormal', 'Pending Review', 'Critical'],
      default: 'Normal',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, 'Notes cannot exceed 500 characters'],
    },
    isPlaceholderDemo: {
      type: Boolean,
      default: true, // Clearly marks placeholder demo record (Requirement 10)
    },
  },
  { _id: true }
);

/**
 * Emergency Medical Profile Schema for LifeLink
 */
const emergencyProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID reference is required'],
      unique: true,
      index: true,
    },
    bloodGroup: {
      type: String,
      enum: [
        'A+ Positive',
        'A- Negative',
        'B+ Positive',
        'B- Negative',
        'AB+ Positive',
        'AB- Negative',
        'O+ Positive',
        'O- Negative',
        'A+',
        'A-',
        'B+',
        'B-',
        'AB+',
        'AB-',
        'O+',
        'O-',
        'Unknown',
      ],
      default: 'Unknown',
    },
    bloodGroupShort: {
      type: String,
      trim: true,
      default: 'Unknown',
    },
    allergies: {
      type: [
        {
          type: String,
          trim: true,
          maxlength: [80, 'Allergy item cannot exceed 80 characters'],
        },
      ],
      default: [],
    },
    medicalHistory: {
      type: [
        {
          type: String,
          trim: true,
          maxlength: [100, 'Condition name cannot exceed 100 characters'],
        },
      ],
      default: [],
    },
    majorConditions: {
      type: [
        {
          type: String,
          trim: true,
          maxlength: [100, 'Condition name cannot exceed 100 characters'],
        },
      ],
      default: [],
    },
    currentMedications: {
      type: [
        {
          type: String,
          trim: true,
          maxlength: [150, 'Medication item cannot exceed 150 characters'],
        },
      ],
      default: [],
    },
    surgicalHistory: {
      type: [
        {
          type: String,
          trim: true,
          maxlength: [150, 'Surgical history item cannot exceed 150 characters'],
        },
      ],
      default: [],
    },
    emergencyContact: {
      name: {
        type: String,
        trim: true,
        maxlength: [100, 'Contact name cannot exceed 100 characters'],
        default: '',
      },
      relationship: {
        type: String,
        trim: true,
        maxlength: [60, 'Relationship cannot exceed 60 characters'],
        default: 'Emergency Contact',
      },
      phone: {
        type: String,
        trim: true,
        match: [/^[+]?[0-9\s-]{0,20}$/, 'Invalid emergency phone number format'],
        default: '',
      },
      alternatePhone: {
        type: String,
        trim: true,
        default: '',
      },
    },
    fundingContact: {
      provider: {
        type: String,
        trim: true,
        maxlength: [100, 'Insurance provider name cannot exceed 100 characters'],
        default: '',
      },
      policyNumber: {
        type: String,
        trim: true,
        maxlength: [80, 'Policy number cannot exceed 80 characters'],
        default: '',
      },
      coverageType: {
        type: String,
        trim: true,
        default: 'Emergency Medical Cover',
      },
      tpaHelpdesk: {
        type: String,
        trim: true,
        default: '',
      },
      emergencyFundingApproved: {
        type: Boolean,
        default: false,
      },
    },
    labReports: {
      type: [labReportSchema],
      default: [],
    },
    qrCodeDataUrl: {
      type: String,
      default: null,
    },
    qrToken: {
      type: String,
      unique: true,
      sparse: true,
    },
  },
  {
    timestamps: true,
  }
);

// Pre-save hook: compute bloodGroupShort automatically
emergencyProfileSchema.pre('save', function (next) {
  if (this.bloodGroup && this.bloodGroup !== 'Unknown') {
    this.bloodGroupShort = this.bloodGroup.split(' ')[0];
  } else {
    this.bloodGroupShort = 'Unknown';
  }
  next();
});

export const EmergencyProfile =
  mongoose.models.EmergencyProfile ||
  mongoose.model('EmergencyProfile', emergencyProfileSchema);
