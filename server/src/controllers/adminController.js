import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { AuditLog, decoupledAuditLogs, recordAuditLog } from '../models/AuditLog.js';
import { sendSuccess, sendError } from '../utils/response.js';

/**
 * @desc    List all doctors with optional status filter
 * @route   GET /api/admin/doctors
 * @access  Private (Admin only)
 */
export const getAllDoctors = async (req, res) => {
  const { status } = req.query;
  const filter = { role: 'doctor' };
  if (status && ['pending', 'approved', 'rejected'].includes(status)) {
    filter.doctorVerificationStatus = status;
  }

  if (mongoose.connection.readyState !== 1) {
    const mockDoctors = [
      {
        _id: 'doc_demo_1',
        fullName: 'Dr. Amit Deshmukh',
        email: 'amit.deshmukh@lifelink.demo',
        mobileNumber: '+91 98230 11223',
        role: 'doctor',
        medicalRegistrationNumber: 'MCI-2018-884920',
        stateMedicalCouncil: 'Maharashtra Medical Council',
        specialization: 'Emergency Medicine',
        hospitalName: 'Ruby Hall Clinic, Pune',
        doctorVerificationStatus: status || 'pending',
        createdAt: new Date().toISOString(),
      },
    ];
    return sendSuccess(res, mockDoctors, 'Doctor list retrieved (decoupled mode).');
  }

  try {
    const doctors = await User.find(filter)
      .select('-password')
      .sort({ createdAt: -1 });

    return sendSuccess(
      res,
      doctors,
      `Retrieved ${doctors.length} doctor account records.`
    );
  } catch (err) {
    throw err;
  }
};

/**
 * @desc    List all pending doctor verification requests
 * @route   GET /api/admin/doctors/pending
 * @access  Private (Admin only)
 */
export const getPendingDoctors = async (req, res) => {
  if (mongoose.connection.readyState !== 1) {
    const mockPending = [
      {
        _id: 'doc_pending_demo_1',
        fullName: 'Dr. Amit Deshmukh',
        email: 'amit.deshmukh@lifelink.demo',
        mobileNumber: '+91 98230 11223',
        role: 'doctor',
        medicalRegistrationNumber: 'MCI-2018-884920',
        stateMedicalCouncil: 'Maharashtra Medical Council',
        specialization: 'Emergency Medicine',
        hospitalName: 'Ruby Hall Clinic, Pune',
        doctorVerificationStatus: 'pending',
        createdAt: new Date().toISOString(),
      },
    ];
    return sendSuccess(res, mockPending, 'Pending doctors retrieved (decoupled mode).');
  }

  try {
    const pendingDoctors = await User.find({
      role: 'doctor',
      doctorVerificationStatus: 'pending',
    })
      .select('-password')
      .sort({ createdAt: -1 });

    return sendSuccess(
      res,
      pendingDoctors,
      `Retrieved ${pendingDoctors.length} pending doctor verification requests.`
    );
  } catch (err) {
    throw err;
  }
};

/**
 * @desc    Approve or reject doctor verification request with reason
 * @route   PUT /api/admin/doctors/:id/verify
 * @access  Private (Admin only)
 */
export const verifyDoctorStatus = async (req, res) => {
  const { id } = req.params;
  const { status, reason = '' } = req.body; // 'approved' | 'rejected'

  if (!['approved', 'rejected'].includes(status)) {
    return sendError(
      res,
      'Status must be either "approved" or "rejected".',
      400
    );
  }

  const adminUser = req.user;
  const adminId = adminUser?._id || adminUser?.id || null;
  const adminName = adminUser?.fullName || 'Hospital Administrator';

  if (mongoose.connection.readyState !== 1 || !mongoose.Types.ObjectId.isValid(id)) {
    // Decoupled mode
    await recordAuditLog({
      actorId: adminId,
      actorName: adminName,
      actorRole: 'admin',
      action: 'VERIFICATION_STATUS_CHANGE',
      outcome: status === 'approved' ? 'GRANTED' : 'BLOCKED',
      reason: reason || `Doctor verification status updated to ${status} (Demo Mode).`,
      accessLevel: 'Admin Review',
    });

    return sendSuccess(
      res,
      {
        _id: id,
        doctorVerificationStatus: status,
        verificationRejectionReason: status === 'rejected' ? reason : '',
        verifiedAt: new Date(),
        verifiedBy: adminId,
      },
      `Doctor account status has been updated to "${status}".`
    );
  }

  try {
    const doctor = await User.findOne({ _id: id, role: 'doctor' });
    if (!doctor) {
      return sendError(res, 'Doctor account not found.', 404);
    }

    const validAdminObjectId = mongoose.Types.ObjectId.isValid(adminId) ? adminId : null;

    doctor.doctorVerificationStatus = status;
    doctor.verificationRejectionReason = status === 'rejected' ? (reason || 'Credentials could not be verified with State Medical Council.') : '';
    doctor.verifiedAt = new Date();
    doctor.verifiedBy = validAdminObjectId;

    // Append to doctor's verification audit trail (Requirement 7)
    if (!doctor.verificationAuditTrail) {
      doctor.verificationAuditTrail = [];
    }
    doctor.verificationAuditTrail.push({
      action: status,
      status,
      changedBy: validAdminObjectId,
      changedByName: adminName,
      reason: reason || `Doctor verification status updated to ${status}.`,
      timestamp: new Date(),
    });

    await doctor.save();

    // Centralized audit log entry (Audit Trail Requirement 1 & 2)
    await recordAuditLog({
      actorId: adminId,
      actorName: adminName,
      actorRole: 'admin',
      patientId: null,
      patientName: doctor.fullName,
      action: 'VERIFICATION_STATUS_CHANGE',
      outcome: status === 'approved' ? 'GRANTED' : 'BLOCKED',
      reason: reason || `Doctor credential status changed to ${status}`,
      accessLevel: 'Admin Review',
    });

    return sendSuccess(
      res,
      doctor.toSafeObject(),
      `Doctor account status has been updated to "${status}".`
    );
  } catch (err) {
    return sendError(res, err.message || 'Failed to update doctor verification status.', 500);
  }
};

/**
 * @desc    Get system-wide audit logs for admin inspection
 * @route   GET /api/admin/audit-logs
 * @access  Private (Admin only)
 */
export const getAdminAuditLogs = async (req, res) => {
  const { limit = 50, action, outcome } = req.query;

  if (mongoose.connection.readyState !== 1) {
    return sendSuccess(
      res,
      decoupledAuditLogs.slice(0, parseInt(limit, 10)),
      'System audit logs retrieved (decoupled mode).'
    );
  }

  try {
    const filter = {};
    if (action) filter.action = action;
    if (outcome) filter.outcome = outcome;

    const logs = await AuditLog.find(filter)
      .sort({ timestamp: -1 })
      .limit(parseInt(limit, 10));

    return sendSuccess(
      res,
      logs,
      `Retrieved ${logs.length} system audit log records.`
    );
  } catch (err) {
    throw err;
  }
};
