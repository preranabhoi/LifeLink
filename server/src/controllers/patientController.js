import mongoose from 'mongoose';
import { EmergencyProfile } from '../models/EmergencyProfile.js';
import { User } from '../models/User.js';
import { sendSuccess, sendError } from '../utils/response.js';
import { config } from '../config/env.js';

// In-memory decoupled store for testing or offline demonstrations
export const decoupledProfiles = new Map();

/**
 * Validates medical profile completeness for emergency readiness
 */
export const checkProfileCompleteness = (profile, user) => {
  const hasUser = Boolean(user && user.fullName && user.fullName.trim().length >= 2);
  const hasBlood = Boolean(profile && profile.bloodGroup && profile.bloodGroup !== 'Unknown');
  const hasContactName = Boolean(
    profile?.emergencyContact?.name && profile.emergencyContact.name.trim().length >= 2
  );
  const hasContactPhone = Boolean(
    profile?.emergencyContact?.phone && profile.emergencyContact.phone.trim().length >= 7
  );

  const isComplete = hasUser && hasBlood && hasContactName && hasContactPhone;
  const missingFields = [];
  if (!hasUser) missingFields.push('Full Name');
  if (!hasBlood) missingFields.push('Blood Group');
  if (!hasContactName) missingFields.push('Emergency Contact Name');
  if (!hasContactPhone) missingFields.push('Emergency Contact Phone');

  return { isComplete, missingFields };
};

/**
 * @desc    Get logged in patient's profile and medical data
 * @route   GET /api/patient/profile
 * @access  Private (Patient only)
 */
export const getPatientProfile = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id;

    // Check if database is connected
    if (mongoose.connection.readyState !== 1 || !mongoose.Types.ObjectId.isValid(userId)) {
      if (config.isProduction) {
        return sendError(res, 'Database connection is currently unavailable.', 503);
      }
      const cached = decoupledProfiles.get(String(userId));
      if (cached) {
        return sendSuccess(res, cached, 'Patient profile retrieved successfully (decoupled mode).');
      }

      return sendSuccess(
        res,
        {
          user: req.user,
          medicalProfile: {
            bloodGroup: '',
            bloodGroupShort: '',
            allergies: [],
            medicalHistory: [],
            majorConditions: [],
            currentMedications: [],
            surgicalHistory: [],
            emergencyContact: {
              name: '',
              relationship: '',
              phone: '',
            },
            fundingContact: {
              provider: '',
              policyNumber: '',
              tpaHelpdesk: '',
            },
            labReports: [],
          },
          isProfileComplete: false,
          missingFields: ['Blood Group', 'Emergency Contact Name', 'Emergency Contact Phone'],
        },
        'Patient profile retrieved successfully (decoupled mode).'
      );
    }

    const user = await User.findById(userId).select('-password');
    if (!user) {
      return sendError(res, 'User profile not found.', 404);
    }

    let profile = await EmergencyProfile.findOne({ userId });

    // If profile does not exist yet, initialize it
    if (!profile) {
      profile = await EmergencyProfile.create({
        userId,
        bloodGroup: 'Unknown',
        allergies: [],
        medicalHistory: [],
        majorConditions: [],
        currentMedications: [],
        surgicalHistory: [],
        emergencyContact: {
          name: '',
          relationship: 'Emergency Contact',
          phone: user.mobileNumber || '',
        },
        qrToken: undefined,
      });
    }

    const completeness = checkProfileCompleteness(profile, user);

    return sendSuccess(
      res,
      {
        user: user.toSafeObject(),
        medicalProfile: profile,
        isProfileComplete: completeness.isComplete,
        missingFields: completeness.missingFields,
      },
      'Patient profile retrieved successfully.'
    );
  } catch (err) {
    throw err;
  }
};

/**
 * @desc    Update logged in patient's demographics & medical profile
 * @route   PUT /api/patient/profile
 * @access  Private (Patient only - strictly bound to authenticated user id)
 */
export const updatePatientMedicalProfile = async (req, res) => {
  const userId = req.user._id || req.user.id;
  const {
    // Demographics
    fullName,
    dateOfBirth,
    gender,

    // Clinical Information
    bloodGroup,
    allergies,
    medicalHistory,
    majorConditions,
    currentMedications,
    surgicalHistory,
    emergencyContact,
    fundingContact,
    labReports,
  } = req.body;

  // Server-side validation
  if (fullName && fullName.trim().length < 2) {
    return sendError(res, 'Full name must be at least 2 characters long.', 400);
  }

  if (emergencyContact?.phone && !/^[+]?[0-9\s-]{7,20}$/.test(emergencyContact.phone.trim())) {
    return sendError(res, 'Please provide a valid emergency contact phone number.', 400);
  }

  // Handle Decoupled Mode (When MongoDB is offline/test)
  if (mongoose.connection.readyState !== 1 || !mongoose.Types.ObjectId.isValid(userId)) {
    if (config.isProduction) {
      return sendError(
        res,
        'Database connection unavailable. Medical profile changes cannot be saved in production without an active database.',
        503
      );
    }
    const shortBlood = bloodGroup && bloodGroup !== 'Unknown' ? bloodGroup.split(' ')[0] : 'Unknown';
    const updatedUser = {
      ...req.user,
      fullName: fullName || req.user.fullName,
      dateOfBirth: dateOfBirth || req.user.dateOfBirth,
      gender: gender || req.user.gender,
      identityVerificationStatus: req.user.identityVerificationStatus || 'not_started',
      isOfficialAadhaarVerified: false,
      identityVerificationDisclaimer: 'Demo verification only — not verified by UIDAI.',
    };

    const updatedProfile = {
      userId,
      bloodGroup: bloodGroup || 'B+ Positive',
      bloodGroupShort: shortBlood,
      allergies: Array.isArray(allergies) ? allergies : [],
      medicalHistory: Array.isArray(medicalHistory) ? medicalHistory : [],
      majorConditions: Array.isArray(majorConditions) ? majorConditions : (medicalHistory || []),
      currentMedications: Array.isArray(currentMedications) ? currentMedications : [],
      surgicalHistory: Array.isArray(surgicalHistory) ? surgicalHistory : [],
      emergencyContact: emergencyContact || {},
      fundingContact: fundingContact || {},
      labReports: Array.isArray(labReports) ? labReports : [],
    };

    decoupledProfiles.set(String(userId), {
      user: updatedUser,
      medicalProfile: updatedProfile,
    });

    return sendSuccess(
      res,
      {
        user: updatedUser,
        medicalProfile: updatedProfile,
      },
      'Medical profile updated successfully in decoupled test mode.'
    );
  }

  try {
    // 1. Update User Demographics if provided
    const user = await User.findById(userId);
    if (!user) {
      return sendError(res, 'User record not found.', 404);
    }

    if (fullName) user.fullName = fullName.trim();
    if (dateOfBirth) user.dateOfBirth = dateOfBirth.trim();
    if (gender) user.gender = gender;
    await user.save();

    // 2. Update Emergency Profile
    let profile = await EmergencyProfile.findOne({ userId });
    if (!profile) {
      profile = new EmergencyProfile({ userId });
    }

    if (bloodGroup !== undefined) profile.bloodGroup = bloodGroup;
    if (allergies !== undefined) profile.allergies = Array.isArray(allergies) ? allergies : [];
    if (medicalHistory !== undefined) profile.medicalHistory = Array.isArray(medicalHistory) ? medicalHistory : [];
    if (majorConditions !== undefined) profile.majorConditions = Array.isArray(majorConditions) ? majorConditions : [];
    if (currentMedications !== undefined) profile.currentMedications = Array.isArray(currentMedications) ? currentMedications : [];
    if (surgicalHistory !== undefined) profile.surgicalHistory = Array.isArray(surgicalHistory) ? surgicalHistory : [];
    if (emergencyContact !== undefined) profile.emergencyContact = emergencyContact;
    if (fundingContact !== undefined) profile.fundingContact = fundingContact;
    if (labReports !== undefined && Array.isArray(labReports)) profile.labReports = labReports;

    await profile.save();

    const completeness = checkProfileCompleteness(profile, user);

    return sendSuccess(
      res,
      {
        user: user.toSafeObject(),
        medicalProfile: profile,
        isProfileComplete: completeness.isComplete,
        missingFields: completeness.missingFields,
      },
      'Medical profile saved and persisted successfully.'
    );
  } catch (err) {
    throw err;
  }
};

/**
 * @desc    Get authenticated patient's audit trail history (Audit Trail Requirement 5)
 * @route   GET /api/patient/audit-trail
 * @access  Private (Patient only - strictly restricted to self)
 */
export const getPatientAuditTrail = async (req, res) => {
  const userId = req.user._id || req.user.id;
  const requestedPatientId = req.query.patientId;

  // Enforce boundary: Patient cannot inspect another patient's audit trail (Test 4)
  if (
    requestedPatientId &&
    requestedPatientId !== String(userId) &&
    req.user.role === 'patient'
  ) {
    return sendError(
      res,
      'Access denied: You are not authorized to view another patient\'s audit history.',
      403
    );
  }

  if (mongoose.connection.readyState !== 1 || !mongoose.Types.ObjectId.isValid(userId)) {
    if (config.isProduction) {
      return sendError(res, 'Database connection unavailable.', 503);
    }
    const mockTrail = [
      {
        _id: 'aud_mock_1',
        accessorName: 'Paramedic - Rohit Patil',
        accessorRole: 'LifeLink Paramedic',
        organization: '108 Emergency Response Team',
        accessType: 'LIMITED ACCESS',
        accessLevel: 'Paramedic Emergency Summary',
        reason: 'Emergency QR Scan',
        timestamp: new Date().toLocaleString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        }),
      },
    ];
    return sendSuccess(
      res,
      mockTrail,
      'Patient audit history retrieved (decoupled mode).'
    );
  }

  try {
    const profile = await EmergencyProfile.findOne({ userId });
    const auditTrail = profile?.auditTrail || [];

    return sendSuccess(
      res,
      auditTrail,
      `Retrieved ${auditTrail.length} access audit events.`
    );
  } catch (err) {
    throw err;
  }
};

/**
 * @desc    Add a safe placeholder lab diagnostic report record (Requirement 10)
 * @route   POST /api/patient/lab-reports
 * @access  Private (Patient only)
 */
export const addLabReportRecord = async (req, res) => {
  const userId = req.user._id || req.user.id;
  const { name, date, hospital, status, notes } = req.body;

  if (!name || !name.trim()) {
    return sendError(res, 'Report name is required.', 400);
  }

  const newReport = {
    name: name.trim(),
    date: date ? date.trim() : new Date().toISOString().split('T')[0],
    hospital: hospital ? hospital.trim() : 'Diagnostic Laboratory',
    status: status || 'Normal',
    notes: notes ? notes.trim() : '',
    isPlaceholderDemo: true,
  };

  if (mongoose.connection.readyState !== 1 || !mongoose.Types.ObjectId.isValid(userId)) {
    if (config.isProduction) {
      return sendError(res, 'Database connection unavailable. Lab reports cannot be saved in production without an active database.', 503);
    }
    const reportItem = { _id: `lr_${Date.now()}`, ...newReport };
    const cached = decoupledProfiles.get(String(userId));
    if (cached && cached.medicalProfile) {
      if (!Array.isArray(cached.medicalProfile.labReports)) {
        cached.medicalProfile.labReports = [];
      }
      cached.medicalProfile.labReports.push(reportItem);
    }
    return sendSuccess(
      res,
      { report: reportItem },
      'Lab report record added in decoupled mode.',
      201
    );
  }

  try {
    let profile = await EmergencyProfile.findOne({ userId });
    if (!profile) {
      profile = await EmergencyProfile.create({ userId });
    }

    profile.labReports.push(newReport);
    await profile.save();

    const createdReport = profile.labReports[profile.labReports.length - 1];

    return sendSuccess(
      res,
      { report: createdReport },
      'Diagnostic lab report record added successfully.',
      201
    );
  } catch (err) {
    throw err;
  }
};

/**
 * @desc    Complete Safe Demo Identity Confirmation (Compliance: Prototype demo only)
 * @route   POST /api/patient/demo-identity-verify
 * @access  Private (Patient / User)
 */
export const completeDemoIdentityVerification = async (req, res) => {
  const userId = req.user._id || req.user.id;

  if (mongoose.connection.readyState !== 1 || !mongoose.Types.ObjectId.isValid(userId)) {
    return sendSuccess(
      res,
      {
        identityVerificationStatus: 'demo_verified',
        isOfficialAadhaarVerified: false,
        identityVerificationDisclaimer: 'Demo verification only — not verified by UIDAI.',
        verificationMethod: 'demo_simulation',
        demoVerificationCompletedAt: new Date().toISOString(),
      },
      'Demo identity verification completed. (Notice: Prototype demo only — not verified by UIDAI).'
    );
  }

  try {
    const user = await User.findById(userId);
    if (!user) {
      return sendError(res, 'User record not found.', 404);
    }

    user.identityVerificationStatus = 'demo_verified';
    user.isOfficialAadhaarVerified = false; // Strictly false: Compliance rule
    user.verificationMethod = 'demo_simulation';
    user.demoVerificationCompletedAt = new Date();
    await user.save();

    return sendSuccess(
      res,
      {
        user: user.toSafeObject(),
        identityVerificationStatus: 'demo_verified',
        isOfficialAadhaarVerified: false,
        identityVerificationDisclaimer: 'Demo verification only — not verified by UIDAI.',
      },
      'Demo identity verification completed successfully. (Prototype Demo Only — Not verified by UIDAI).'
    );
  } catch (err) {
    throw err;
  }
};



