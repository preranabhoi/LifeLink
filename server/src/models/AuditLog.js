
import mongoose from 'mongoose';

const AUDIT_ROLES = [
  'patient',
  'doctor',
  'paramedic',
  'admin',
  'system',
  'unauthenticated',
];

const AUDIT_ACTIONS = [
  'QR_EMERGENCY_SCAN',
  'DOCTOR_CLINICAL_ACCESS',
  'PROFILE_UPDATE',
  'VERIFICATION_STATUS_CHANGE',
  'QR_REVOCATION',
  'QR_REGENERATION',
  'QR_ACCESS_DENIED',
  'ACCESS_DENIED_UNVERIFIED_DOCTOR',
  'ACCESS_DENIED_UNAUTHORIZED',
  'PATIENT_AUDIT_VIEW',
];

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
      required: true,
      trim: true,
      maxlength: 100,
    },

    actorRole: {
      type: String,
      required: true,
      enum: AUDIT_ROLES,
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
      maxlength: 100,
    },

    patientName: {
      type: String,
      trim: true,
      default: '',
      maxlength: 100,
    },

    action: {
      type: String,
      required: true,
      enum: AUDIT_ACTIONS,
    },

    accessLevel: {
      type: String,
      default: 'Emergency Summary',
      maxlength: 100,
    },

    outcome: {
      type: String,
      required: true,
      enum: ['GRANTED', 'LIMITED_GRANTED', 'DENIED', 'BLOCKED'],
      index: true,
    },

    reason: {
      type: String,
      trim: true,
      default: '',
      maxlength: 250,
    },

    organization: {
      type: String,
      trim: true,
      default: 'Emergency Medical Services',
      maxlength: 120,
    },

    ipAddress: {
      type: String,
      default: '',
      maxlength: 64,
    },

    timestamp: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: true,
    minimize: false,
  }
);

auditLogSchema.index({ patientId: 1, timestamp: -1 });
auditLogSchema.index({ actorId: 1, timestamp: -1 });

export const AuditLog =
  mongoose.models.AuditLog ||
  mongoose.model('AuditLog', auditLogSchema);

/**
 * Writes an audit record to MongoDB.
 * Never include passwords, OTPs, QR tokens, or medical record contents.
 */
export const recordAuditLog = async ({
  actorId = null,
  actorName = 'Authorized Personnel',
  actorRole = 'system',
  patientId = null,
  patientLifeLinkId = '',
  patientName = '',
  action = 'QR_EMERGENCY_SCAN',
  accessLevel = 'Emergency Summary',
  outcome = 'GRANTED',
  reason = '',
  organization = 'Emergency Medical Services',
  ipAddress = '',
}) => {
  const safeText = (value, maxLength) =>
    String(value ?? '').trim().slice(0, maxLength);

  const entry = {
    actorId,
    actorName: safeText(actorName, 100) || 'Authorized Personnel',
    actorRole: safeText(actorRole, 40).toLowerCase(),
    patientId,
    patientLifeLinkId: safeText(patientLifeLinkId, 100),
    patientName: safeText(patientName, 100),
    action,
    accessLevel: safeText(accessLevel, 100),
    outcome,
    reason: safeText(reason, 250),
    organization: safeText(organization, 120),
    ipAddress: safeText(ipAddress, 64),
    timestamp: new Date(),
  };

  // Let persistence errors reach the caller so sensitive operations
  // can handle logging failure explicitly.
  return AuditLog.create(entry);
};

export default AuditLog;
