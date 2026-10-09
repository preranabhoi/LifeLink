import mongoose from 'mongoose';

/**
 * System Audit Log Schema
 * Records access attempts, verification changes, and emergency scans.
 * Crucial Rule (Audit Trail Requirement 3): NEVER store passwords, tokens, Aadhaar numbers, or raw medical record contents!
 */
const auditLogSchema = new mongoose.Schema(
  {
    actorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    actorName: {
      type: String,
      required: [true, 'Actor name is required'],
      trim: true,
    },
    actorRole: {
      type: String,
      required: [true, 'Actor role is required'],
      trim: true,
      enum: ['patient', 'doctor', 'paramedic', 'admin', 'system', 'unauthenticated'],
    },
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    patientLifeLinkId: {
      type: String,
      trim: true,
      default: '',
      index: true,
    },
    patientName: {
      type: String,
      trim: true,
      default: '',
    },
    action: {
      type: String,
      required: true,
      enum: [
        'QR_EMERGENCY_SCAN',
        'DOCTOR_CLINICAL_ACCESS',
        'PROFILE_UPDATE',
        'VERIFICATION_STATUS_CHANGE',
        'QR_REVOCATION',
        'QR_REGENERATION',
        'ACCESS_DENIED_UNVERIFIED_DOCTOR',
        'ACCESS_DENIED_UNAUTHORIZED',
        'PATIENT_AUDIT_VIEW',
      ],
    },
    accessLevel: {
      type: String,
      default: 'Emergency Summary',
    },
    outcome: {
      type: String,
      enum: ['GRANTED', 'LIMITED_GRANTED', 'DENIED', 'BLOCKED'],
      required: true,
      index: true,
    },
    reason: {
      type: String,
      trim: true,
      default: '',
    },
    organization: {
      type: String,
      trim: true,
      default: 'Emergency Medical Services',
    },
    ipAddress: {
      type: String,
      default: '127.0.0.1',
    },
    timestamp: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// In-memory array fallback for decoupled testing
export const decoupledAuditLogs = [];

/**
 * Safe Audit Logger Helper
 * Ensures sanitization before persistence
 */
export const recordAuditLog = async ({
  actorId = null,
  actorName = 'Authorized Personnel',
  actorRole = 'paramedic',
  patientId = null,
  patientLifeLinkId = '',
  patientName = '',
  action = 'QR_EMERGENCY_SCAN',
  accessLevel = 'Emergency Summary',
  outcome = 'GRANTED',
  reason = '',
  organization = 'Emergency Services',
  ipAddress = '127.0.0.1',
}) => {
  const sanitizedEntry = {
    actorId,
    actorName: String(actorName).trim().substring(0, 100),
    actorRole: String(actorRole).trim().toLowerCase(),
    patientId,
    patientLifeLinkId: String(patientLifeLinkId).trim().toUpperCase(),
    patientName: String(patientName).trim().substring(0, 100),
    action,
    accessLevel,
    outcome,
    reason: String(reason).trim().substring(0, 250),
    organization: String(organization).trim().substring(0, 120),
    ipAddress: String(ipAddress).trim(),
    timestamp: new Date(),
  };

  if (mongoose.connection.readyState === 1) {
    try {
      const log = await AuditLog.create(sanitizedEntry);
      return log;
    } catch (err) {
      console.warn('Failed to write audit log to MongoDB:', err.message);
    }
  }

  // Record in memory store
  const mockLog = {
    _id: `aud_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
    ...sanitizedEntry,
  };
  decoupledAuditLogs.unshift(mockLog);
  if (decoupledAuditLogs.length > 200) decoupledAuditLogs.pop();
  return mockLog;
};

export const AuditLog =
  mongoose.models.AuditLog || mongoose.model('AuditLog', auditLogSchema);
