
import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { EmergencyProfile } from '../models/EmergencyProfile.js';
import { recordAuditLog } from '../models/AuditLog.js';
import { sendSuccess, sendError } from '../utils/response.js';

const isDatabaseReady = () => mongoose.connection.readyState === 1;

const getCurrentDoctor = async (req) => {
  const userId = req.user?._id || req.user?.id;
  if (!userId || !mongoose.Types.ObjectId.isValid(String(userId))) {
    return null;
  }

  return User.findOne({ _id: userId, role: 'doctor' }).select('-password');
};

/**
 * PUT /api/doctor/credentials
 * Submit or update doctor credentials for admin review.
 */
export const submitDoctorCredentials = async (req, res) => {
  if (!isDatabaseReady()) {
    return sendError(res, 'Database is unavailable. Credentials were not saved.', 503);
  }

  const registrationNumber = String(req.body?.medicalRegistrationNumber || '').trim();
  const council = String(req.body?.stateMedicalCouncil || '').trim();
  const hospitalName = String(req.body?.hospitalName || '').trim();
  const specialization = String(req.body?.specialization || '').trim();

  if (!registrationNumber || !council) {
    return sendError(
      res,
      'Medical registration number and state medical council are required.',
      400
    );
  }

  try {
    const doctor = await getCurrentDoctor(req);

    if (!doctor) {
      return sendError(res, 'Doctor account not found.', 404);
    }

    // Prevent two doctors from using the same registration number.
    const duplicate = await User.findOne({
      _id: { $ne: doctor._id },
      role: 'doctor',
      medicalRegistrationNumber: registrationNumber,
    });

    if (duplicate) {
      return sendError(res, 'That medical registration number is already in use.', 409);
    }

    doctor.medicalRegistrationNumber = registrationNumber;
    doctor.stateMedicalCouncil = council;

    if (hospitalName) doctor.hospitalName = hospitalName;
    if (specialization) doctor.specialization = specialization;

    // Any new credential submission must be reviewed again.
    doctor.doctorVerificationStatus = 'pending';
    doctor.verificationRejectionReason = '';
    doctor.verifiedAt = null;
    doctor.verifiedBy = null;

    if (!Array.isArray(doctor.verificationAuditTrail)) {
      doctor.verificationAuditTrail = [];
    }

    doctor.verificationAuditTrail.push({
      action: 'submitted',
      status: 'pending',
      changedBy: doctor._id,
      changedByName: doctor.fullName,
      reason: `Credentials submitted for review with council: ${council}`,
      timestamp: new Date(),
    });

    await doctor.save();

    await recordAuditLog({
      actorId: doctor._id,
      actorName: doctor.fullName,
      actorRole: 'doctor',
      action: 'VERIFICATION_STATUS_CHANGE',
      outcome: 'LIMITED_GRANTED',
      reason: 'Doctor submitted credentials for administrative review.',
      accessLevel: 'Doctor Credential Submission',
      organization: doctor.hospitalName || '',
    });

    return sendSuccess(
      res,
      typeof doctor.toSafeObject === 'function'
        ? doctor.toSafeObject()
        : doctor.toObject({ transform: true }),
      'Credentials submitted. Your status is pending administrator review.'
    );
  } catch (error) {
    console.error('submitDoctorCredentials failed:', error.message);
    if (error?.code === 11000) {
      return sendError(res, 'That medical registration number is already in use.', 409);
    }
    return sendError(res, 'Unable to save doctor credentials.', 500);
  }
};

/**
 * GET /api/doctor/status
 * Return the current doctor's verification status and history.
 */
export const getDoctorVerificationStatus = async (req, res) => {
  if (!isDatabaseReady()) {
    return sendError(res, 'Database is unavailable.', 503);
  }

  try {
    const doctor = await getCurrentDoctor(req);

    if (!doctor) {
      return sendError(res, 'Doctor account not found.', 404);
    }

    return sendSuccess(
      res,
      {
        doctorVerificationStatus: doctor.doctorVerificationStatus || 'pending',
        medicalRegistrationNumber: doctor.medicalRegistrationNumber || '',
        stateMedicalCouncil: doctor.stateMedicalCouncil || '',
        hospitalName: doctor.hospitalName || '',
        specialization: doctor.specialization || '',
        verificationRejectionReason: doctor.verificationRejectionReason || '',
        verificationAuditTrail: doctor.verificationAuditTrail || [],
        verifiedAt: doctor.verifiedAt || null,
      },
      'Doctor verification status retrieved.'
    );
  } catch (error) {
    console.error('getDoctorVerificationStatus failed:', error.message);
    return sendError(res, 'Unable to retrieve verification status.', 500);
  }
};

/**
 * GET /api/doctor/patient/:id
 * Only currently approved doctors can retrieve full patient records.
 * The patient identifier can be a MongoDB ObjectId or LifeLink ID.
 */
export const getPatientMedicalRecords = async (req, res) => {
  const requestedId = String(req.params?.id || '').trim();

  if (!requestedId) {
    return sendError(res, 'Patient identifier is required.', 400);
  }

  if (!isDatabaseReady()) {
    return sendError(res, 'Database is unavailable. Patient records cannot be retrieved.', 503);
  }

  try {
    // Do not rely only on the role/status embedded in the JWT.
    const doctor = await getCurrentDoctor(req);

    if (!doctor) {
      return sendError(res, 'Doctor account not found.', 404);
    }

    if (doctor.doctorVerificationStatus !== 'approved') {
      await recordAuditLog({
        actorId: doctor._id,
        actorName: doctor.fullName || 'Unverified Doctor',
        actorRole: 'doctor',
        patientLifeLinkId: requestedId,
        action: 'ACCESS_DENIED_UNVERIFIED_DOCTOR',
        outcome: 'DENIED',
        reason: `Doctor verification status is ${doctor.doctorVerificationStatus || 'pending'}.`,
        accessLevel: 'Full Doctor Access',
        organization: doctor.hospitalName || '',
      });

      return sendError(
        res,
        'Your credentials are not approved. Patient records are restricted until an administrator approves your account.',
        403,
        { status: doctor.doctorVerificationStatus || 'pending' }
      );
    }

    const patientFilter = {
      role: 'patient',
      $or: [
        { lifeLinkId: requestedId.toUpperCase() },
        ...(mongoose.Types.ObjectId.isValid(requestedId)
          ? [{ _id: requestedId }]
          : []),
      ],
    };

    const patient = await User.findOne(patientFilter).select('-password');

    if (!patient) {
      return sendError(res, 'Patient not found.', 404);
    }

    const medicalProfile = await EmergencyProfile.findOne({
      userId: patient._id,
    });

    // Record access in the profile's audit trail.
    if (medicalProfile) {
      if (!Array.isArray(medicalProfile.auditTrail)) {
        medicalProfile.auditTrail = [];
      }

      medicalProfile.auditTrail.unshift({
        accessorName: doctor.fullName || 'Approved Physician',
        accessorRole: 'doctor',
        accessorId: doctor._id,
        organization: doctor.hospitalName || 'Clinical Care',
        accessType: 'ACCESS GRANTED',
        accessLevel: 'Full Doctor Access',
        reason: 'Patient record accessed by an approved doctor.',
        timestamp: new Date(),
      });

      // Keep the embedded trail bounded.
      if (medicalProfile.auditTrail.length > 50) {
        medicalProfile.auditTrail = medicalProfile.auditTrail.slice(0, 50);
      }

      await medicalProfile.save();
    }

    await recordAuditLog({
      actorId: doctor._id,
      actorName: doctor.fullName,
      actorRole: 'doctor',
      patientId: patient._id,
      patientLifeLinkId: patient.lifeLinkId,
      patientName: patient.fullName,
      action: 'DOCTOR_CLINICAL_ACCESS',
      outcome: 'GRANTED',
      reason: 'Patient record accessed by an approved doctor.',
      accessLevel: 'Full Doctor Access',
      organization: doctor.hospitalName || 'Clinical Care',
    });

    return sendSuccess(
      res,
      {
        patient: {
          _id: patient._id,
          fullName: patient.fullName,
          lifeLinkId: patient.lifeLinkId,
          dateOfBirth: patient.dateOfBirth,
          gender: patient.gender,
          isIdentityVerified: Boolean(patient.isIdentityVerified),
        },
        medicalProfile: medicalProfile || null,
        accessGrantedBy: 'Approved Doctor',
        accessTimestamp: new Date().toISOString(),
      },
      'Patient medical record retrieved.'
    );
  } catch (error) {
    console.error('getPatientMedicalRecords failed:', error.message);
    return sendError(res, 'Unable to retrieve patient medical records.', 500);
  }
};
