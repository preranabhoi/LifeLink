import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { EmergencyProfile } from '../models/EmergencyProfile.js';
import { AuditLog, recordAuditLog } from '../models/AuditLog.js';
import { sendSuccess, sendError } from '../utils/response.js';

/**
 * @desc    Submit or update doctor verification credentials (Medical Reg No + State Medical Council)
 * @route   PUT /api/doctor/credentials
 * @access  Private (Doctor only)
 */
export const submitDoctorCredentials = async (req, res) => {
  const userId = req.user._id || req.user.id;
  const {
    medicalRegistrationNumber,
    stateMedicalCouncil,
    hospitalName,
    specialization,
  } = req.body;

  if (!medicalRegistrationNumber || !stateMedicalCouncil) {
    return sendError(
      res,
      'Medical registration number and state medical council are required.',
      400
    );
  }

  if (mongoose.connection.readyState !== 1 || !mongoose.Types.ObjectId.isValid(userId)) {
    return sendSuccess(
      res,
      {
        medicalRegistrationNumber,
        stateMedicalCouncil,
        hospitalName: hospitalName || 'City Hospital',
        specialization: specialization || 'Emergency Medicine',
        doctorVerificationStatus: 'pending',
      },
      'Doctor credentials submitted for administrative review (decoupled mode).'
    );
  }

  try {
    const doctor = await User.findById(userId);
    if (!doctor || doctor.role !== 'doctor') {
      return sendError(res, 'Doctor account not found.', 404);
    }

    doctor.medicalRegistrationNumber = medicalRegistrationNumber.trim();
    doctor.stateMedicalCouncil = stateMedicalCouncil.trim();
    if (hospitalName) doctor.hospitalName = hospitalName.trim();
    if (specialization) doctor.specialization = specialization.trim();

    // Reset status to pending upon new credential submission (Requirement 5)
    doctor.doctorVerificationStatus = 'pending';
    doctor.verificationRejectionReason = '';

    if (!doctor.verificationAuditTrail) {
      doctor.verificationAuditTrail = [];
    }

    doctor.verificationAuditTrail.push({
      action: 'submitted',
      status: 'pending',
      changedBy: doctor._id,
      changedByName: doctor.fullName,
      reason: `Credentials submitted with Council: ${stateMedicalCouncil}`,
      timestamp: new Date(),
    });

    await doctor.save();

    await recordAuditLog({
      actorId: doctor._id,
      actorName: doctor.fullName,
      actorRole: 'doctor',
      action: 'VERIFICATION_STATUS_CHANGE',
      outcome: 'LIMITED_GRANTED',
      reason: `Doctor submitted credentials for manual demo review (Council: ${stateMedicalCouncil})`,
      accessLevel: 'Doctor Credential Submission',
    });

    return sendSuccess(
      res,
      doctor.toSafeObject(),
      'Doctor credentials submitted successfully. Status is pending manual administrator review.'
    );
  } catch (err) {
    throw err;
  }
};

/**
 * @desc    Get current doctor's verification status & history
 * @route   GET /api/doctor/status
 * @access  Private (Doctor only)
 */
export const getDoctorVerificationStatus = async (req, res) => {
  const userId = req.user._id || req.user.id;

  if (mongoose.connection.readyState !== 1 || !mongoose.Types.ObjectId.isValid(userId)) {
    return sendSuccess(
      res,
      {
        doctorVerificationStatus: req.user.doctorVerificationStatus || 'pending',
        medicalRegistrationNumber: req.user.medicalRegistrationNumber || 'MCI-2018-884920',
        stateMedicalCouncil: req.user.stateMedicalCouncil || 'Maharashtra Medical Council',
        hospitalName: req.user.hospitalName || 'Ruby Hall Clinic, Pune',
        specialization: req.user.specialization || 'Emergency Medicine',
        verificationRejectionReason: '',
        verificationAuditTrail: [],
      },
      'Doctor verification status retrieved (decoupled mode).'
    );
  }

  try {
    const doctor = await User.findById(userId).select('-password');
    if (!doctor) {
      return sendError(res, 'Doctor account not found.', 404);
    }

    return sendSuccess(
      res,
      {
        doctorVerificationStatus: doctor.doctorVerificationStatus,
        medicalRegistrationNumber: doctor.medicalRegistrationNumber,
        stateMedicalCouncil: doctor.stateMedicalCouncil,
        hospitalName: doctor.hospitalName,
        specialization: doctor.specialization,
        verificationRejectionReason: doctor.verificationRejectionReason,
        verificationAuditTrail: doctor.verificationAuditTrail || [],
        verifiedAt: doctor.verifiedAt,
      },
      'Doctor verification status retrieved successfully.'
    );
  } catch (err) {
    throw err;
  }
};

/**
 * @desc    Doctor retrieves full patient medical records (Requires Approved Doctor status)
 * @route   GET /api/doctor/patient/:id
 * @access  Private (Approved Doctor only)
 */
export const getPatientMedicalRecords = async (req, res) => {
  const { id } = req.params;
  const doctor = req.user;

  // Enforce server-side verification check (Requirement 3 & 4)
  if (doctor.doctorVerificationStatus !== 'approved') {
    await recordAuditLog({
      actorId: doctor._id || doctor.id,
      actorName: doctor.fullName || 'Unverified Doctor',
      actorRole: 'doctor',
      patientLifeLinkId: id,
      action: 'ACCESS_DENIED_UNVERIFIED_DOCTOR',
      outcome: 'DENIED',
      reason: `Access blocked: Doctor verification is ${doctor.doctorVerificationStatus || 'pending'}`,
      accessLevel: 'Full Doctor Access Blocked',
    });

    return sendError(
      res,
      'Doctor credentials are not verified. Access to protected patient medical records is forbidden until approved by hospital administrator.',
      403,
      { status: doctor.doctorVerificationStatus }
    );
  }

  if (mongoose.connection.readyState !== 1) {
    await recordAuditLog({
      actorId: doctor._id || doctor.id,
      actorName: doctor.fullName || 'Dr. Verified',
      actorRole: 'doctor',
      patientLifeLinkId: id,
      action: 'DOCTOR_CLINICAL_ACCESS',
      outcome: 'GRANTED',
      reason: 'Full medical record accessed by approved physician (decoupled mode)',
      accessLevel: 'Full Doctor Access',
    });

    return sendSuccess(
      res,
      {
        patient: { fullName: 'Vaishnavi Kale', lifeLinkId: id },
        medicalProfile: {
          bloodGroup: 'B+ Positive',
          allergies: ['Penicillin', 'Sulfa Drugs'],
          medicalHistory: ['Asthma', 'Hypothyroidism'],
          surgicalHistory: ['Appendectomy (2018)'],
          currentMedications: ['Thyronorm 50mcg (Daily)', 'Ventolin Inhaler'],
          labReports: [{ name: 'Thyroid Function Panel', status: 'Normal' }],
        },
      },
      'Patient clinical record retrieved by verified doctor.'
    );
  }

  try {
    // Find patient by Mongo ObjectId or LifeLink ID
    const patient = await User.findOne({
      $or: [
        ...(id.match(/^[0-9a-fA-F]{24}$/) ? [{ _id: id }] : []),
        { lifeLinkId: id.toUpperCase() },
      ],
      role: 'patient',
    }).select('-password');

    if (!patient) {
      return sendError(res, 'Patient not found with the provided identifier.', 404);
    }

    const medicalProfile = await EmergencyProfile.findOne({ userId: patient._id });

    // Record audit event in patient's profile audit trail
    if (medicalProfile) {
      medicalProfile.auditTrail.unshift({
        accessorName: doctor.fullName || 'Approved Physician',
        accessorRole: 'MD (Emergency Medicine)',
        accessorId: doctor._id,
        organization: doctor.hospitalName || 'Hospital Clinical Care',
        accessType: 'ACCESS GRANTED',
        accessLevel: 'Full Doctor Access',
        reason: 'Authorized Physician Clinical Lookup',
      });
      if (medicalProfile.auditTrail.length > 50) {
        medicalProfile.auditTrail = medicalProfile.auditTrail.slice(0, 50);
      }
      await medicalProfile.save();
    }

    // Record system-wide audit entry
    await recordAuditLog({
      actorId: doctor._id,
      actorName: doctor.fullName,
      actorRole: 'doctor',
      patientId: patient._id,
      patientLifeLinkId: patient.lifeLinkId,
      patientName: patient.fullName,
      action: 'DOCTOR_CLINICAL_ACCESS',
      outcome: 'GRANTED',
      reason: 'Authorized physician clinical lookup',
      accessLevel: 'Full Doctor Access',
      organization: doctor.hospitalName || 'Hospital Emergency Dept',
    });

    return sendSuccess(
      res,
      {
        patient: {
          fullName: patient.fullName,
          lifeLinkId: patient.lifeLinkId,
          dateOfBirth: patient.dateOfBirth,
          gender: patient.gender,
          isIdentityVerified: Boolean(patient.isIdentityVerified),
        },
        medicalProfile: medicalProfile || null,
        accessGrantedBy: 'Verified Physician Credential Authorization',
        accessTimestamp: new Date().toISOString(),
      },
      'Full patient medical record retrieved successfully by verified doctor.'
    );
  } catch (err) {
    throw err;
  }
};
