
import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { AuditLog, decoupledAuditLogs, recordAuditLog } from '../models/AuditLog.js';
import { sendSuccess, sendError } from '../utils/response.js';

const isDatabaseReady = () => mongoose.connection.readyState === 1;

const getAdminIdentity = (req) => ({
  id: req.user?._id || req.user?.id || null,
  name: req.user?.fullName || 'Hospital Administrator',
});

const safeLimit = (value, fallback = 50) => {
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(Math.max(parsed, 1), 200);
};

/**
 * GET /api/admin/doctors
 * List doctors, optionally filtered by verification status.
 */
export const getAllDoctors = async (req, res) => {
  if (!isDatabaseReady()) {
    return sendError(
      res,
      'Database is unavailable. Doctor records cannot be retrieved.',
      503
    );
  }

  const { status } = req.query;
  const filter = { role: 'doctor' };

  if (status) {
    if (!['pending', 'approved', 'rejected'].includes(status)) {
      return sendError(res, 'Invalid verification status.', 400);
    }
    filter.doctorVerificationStatus = status;
  }

  try {
    const doctors = await User.find(filter)
      .select('-password')
      .sort({ createdAt: -1 })
      .lean();

    return sendSuccess(res, doctors, `Retrieved ${doctors.length} doctor records.`);
  } catch (error) {
    console.error('getAllDoctors failed:', error.message);
    return sendError(res, 'Unable to retrieve doctor records.', 500);
  }
};

/**
 * GET /api/admin/doctors/pending
 */
export const getPendingDoctors = async (req, res) => {
  if (!isDatabaseReady()) {
    return sendError(res, 'Database is unavailable.', 503);
  }

  try {
    const doctors = await User.find({
      role: 'doctor',
      doctorVerificationStatus: 'pending',
    })
      .select('-password')
      .sort({ createdAt: -1 })
      .lean();

    return sendSuccess(
      res,
      doctors,
      `Retrieved ${doctors.length} pending doctor verification requests.`
    );
  } catch (error) {
    console.error('getPendingDoctors failed:', error.message);
    return sendError(res, 'Unable to retrieve pending doctor requests.', 500);
  }
};

/**
 * PUT /api/admin/doctors/:id/verify
 * Body: { status: "approved" | "rejected", reason?: string }
 */
export const verifyDoctorStatus = async (req, res) => {
  if (!isDatabaseReady()) {
    return sendError(
      res,
      'Database is unavailable. Verification status was not changed.',
      503
    );
  }

  const { id } = req.params;
  const status = String(req.body?.status || '').toLowerCase();
  const reason = typeof req.body?.reason === 'string'
    ? req.body.reason.trim().slice(0, 1000)
    : '';

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return sendError(res, 'Invalid doctor ID.', 400);
  }

  if (!['approved', 'rejected'].includes(status)) {
    return sendError(res, 'Status must be "approved" or "rejected".', 400);
  }

  const { id: adminId, name: adminName } = getAdminIdentity(req);

  try {
    const doctor = await User.findOne({ _id: id, role: 'doctor' });

    if (!doctor) {
      return sendError(res, 'Doctor account not found.', 404);
    }

    const adminObjectId =
      adminId && mongoose.Types.ObjectId.isValid(String(adminId))
        ? new mongoose.Types.ObjectId(String(adminId))
        : null;

    const now = new Date();

    doctor.doctorVerificationStatus = status;
    doctor.verificationRejectionReason =
      status === 'rejected'
        ? reason || 'Credentials could not be verified. Please contact the administrator.'
        : '';
    doctor.verifiedAt = now;
    doctor.verifiedBy = adminObjectId;

    if (!Array.isArray(doctor.verificationAuditTrail)) {
      doctor.verificationAuditTrail = [];
    }

    doctor.verificationAuditTrail.push({
      action: status,
      status,
      changedBy: adminObjectId,
      changedByName: adminName,
      reason: reason || `Doctor verification status changed to ${status}.`,
      timestamp: now,
    });

    await doctor.save();

    await recordAuditLog({
      actorId: adminObjectId,
      actorName: adminName,
      actorRole: 'admin',
      patientId: null,
      patientName: doctor.fullName,
      action: 'VERIFICATION_STATUS_CHANGE',
      outcome: status === 'approved' ? 'GRANTED' : 'BLOCKED',
      reason: reason || `Doctor verification status changed to ${status}.`,
      accessLevel: 'Admin Review',
    });

    return sendSuccess(
      res,
      typeof doctor.toSafeObject === 'function'
        ? doctor.toSafeObject()
        : doctor.toObject({ transform: true }),
      `Doctor verification status updated to "${status}".`
    );
  } catch (error) {
    console.error('verifyDoctorStatus failed:', error.message);
    return sendError(res, 'Unable to update doctor verification status.', 500);
  }
};

/**
 * GET /api/admin/audit-logs
 * Optional query parameters: limit, action, outcome
 */
export const getAdminAuditLogs = async (req, res) => {
  const limit = safeLimit(req.query.limit);

  if (!isDatabaseReady()) {
    return sendError(
      res,
      'Database is unavailable. Persistent audit logs cannot be retrieved.',
      503
    );
  }

  const filter = {};

  if (req.query.action) {
    filter.action = String(req.query.action).slice(0, 100);
  }

  if (req.query.outcome) {
    const allowedOutcomes = ['GRANTED', 'DENIED', 'BLOCKED', 'LIMITED_GRANTED'];
    if (!allowedOutcomes.includes(req.query.outcome)) {
      return sendError(res, 'Invalid audit outcome filter.', 400);
    }
    filter.outcome = req.query.outcome;
  }

  try {
    const logs = await AuditLog.find(filter)
      .sort({ timestamp: -1 })
      .limit(limit)
      .lean();

    return sendSuccess(res, logs, `Retrieved ${logs.length} audit log records.`);
  } catch (error) {
    console.error('getAdminAuditLogs failed:', error.message);
    return sendError(res, 'Unable to retrieve audit logs.', 500);
  }
};
