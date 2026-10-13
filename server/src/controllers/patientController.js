
import mongoose from 'mongoose';
import { EmergencyProfile } from '../models/EmergencyProfile.js';
import { User } from '../models/User.js';
import { sendSuccess, sendError } from '../utils/response.js';
import { config } from '../config/env.js';

// Development-only in-memory profile store.
// Data in this map is not persistent and must not be used in production.
export const decoupledProfiles = new Map();

const isDatabaseReady = () => mongoose.connection.readyState === 1;

const getRequestUserId = (req) => req.user?._id || req.user?.id;

const isValidObjectId = (value) =>
  Boolean(value) && mongoose.Types.ObjectId.isValid(String(value));

const requirePatient = (req, res) => {
  if (!req.user) {
    sendError(res, 'Authentication required.', 401);
    return false;
  }

  if (req.user.role !== 'patient') {
    sendError(res, 'This endpoint is available to patient accounts only.', 403);
    return false;
  }

  return true;
};

const cleanStringArray = (value, fieldName) => {
  if (!Array.isArray(value)) {
    throw new Error(`${fieldName} must be an array.`);
  }

  return value
    .filter((item) => typeof item === 'string')
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 100);
};

const cleanContact = (contact = {}) => {
  if (!contact || typeof contact !== 'object' || Array.isArray(contact)) {
    throw new Error('Emergency contact must be an object.');
  }

  const name = typeof contact.name === 'string' ? contact.name.trim() : '';
  const relationship =
    typeof contact.relationship === 'string'
      ? contact.relationship.trim()
      : '';
  const phone = typeof contact.phone === 'string' ? contact.phone.trim() : '';

  if (name && name.length < 2) {
    throw new Error('Emergency contact name must be at least 2 characters long.');
  }

  if (phone && !/^[+]?[0-9\s()-]{7,20}$/.test(phone)) {
    throw new Error('Please provide a valid emergency contact phone number.');
  }

  return { name, relationship, phone };
};

const cleanFundingContact = (contact = {}) => {
  if (!contact || typeof contact !== 'object' || Array.isArray(contact)) {
    throw new Error('Funding contact must be an object.');
  }

  return {
    provider: typeof contact.provider === 'string' ? contact.provider.trim() : '',
    policyNumber:
      typeof contact.policyNumber === 'string'
        ? contact.policyNumber.trim()
        : '',
    tpaHelpdesk:
      typeof contact.tpaHelpdesk === 'string'
        ? contact.tpaHelpdesk.trim()
        : '',
  };
};

/**
 * Check whether the minimum emergency profile information is present.
 * QR readiness depends on these required fields being saved.
 */
export const checkProfileCompleteness = (profile, user) => {
  const hasName =
    typeof user?.fullName === 'string' && user.fullName.trim().length >= 2;

  const hasBloodGroup =
    typeof profile?.bloodGroup === 'string' &&
    profile.bloodGroup.trim() !== '' &&
    profile.bloodGroup !== 'Unknown';

  const hasContactName =
    typeof profile?.emergencyContact?.name === 'string' &&
    profile.emergencyContact.name.trim().length >= 2;

  const hasContactPhone =
    typeof profile?.emergencyContact?.phone === 'string' &&
    profile.emergencyContact.phone.trim().length >= 7;

  const missingFields = [];

  if (!hasName) missingFields.push('Full Name');
  if (!hasBloodGroup) missingFields.push('Blood Group');
  if (!hasContactName) missingFields.push('Emergency Contact Name');
  if (!hasContactPhone) missingFields.push('Emergency Contact Phone');

  return {
    isComplete: missingFields.length === 0,
    missingFields,
  };
};

/**
 * GET /api/patient/profile
 * Get the authenticated patient's profile and medical information.
 */
export const getPatientProfile = async (req, res) => {
  if (!requirePatient(req, res)) return;

  const userId = getRequestUserId(req);

  if (!isDatabaseReady()) {
    if (config.isProduction) {
      return sendError(res, 'Database unavailable. Patient profile cannot be loaded.', 503);
    }

    const cached = decoupledProfiles.get(String(userId));

    if (cached) {
      const completeness = checkProfileCompleteness(
        cached.medicalProfile,
        cached.user
      );

      return sendSuccess(
        res,
        {
          ...cached,
          isProfileComplete: completeness.isComplete,
          missingFields: completeness.missingFields,
          persistence: 'memory_only',
        },
        'Development profile retrieved from temporary memory.'
      );
    }

    const emptyProfile = {
      bloodGroup: 'Unknown',
      bloodGroupShort: 'Unknown',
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
    };

    const completeness = checkProfileCompleteness(emptyProfile, req.user);

    return sendSuccess(
      res,
      {
        user: req.user,
        medicalProfile: emptyProfile,
        isProfileComplete: completeness.isComplete,
        missingFields: completeness.missingFields,
        persistence: 'memory_only',
      },
      'Empty development profile returned. Changes will not persist until the database is connected.'
    );
  }

  if (!isValidObjectId(userId)) {
    return sendError(res, 'Invalid authenticated user ID.', 401);
  }

  try {
    const user = await User.findOne({ _id: userId, role: 'patient' })
      .select('-password');

    if (!user) {
      return sendError(res, 'Patient account not found.', 404);
    }

    let profile = await EmergencyProfile.findOne({ userId: user._id });

    if (!profile) {
      profile = await EmergencyProfile.create({
        userId: user._id,
        bloodGroup: 'Unknown',
        allergies: [],
        medicalHistory: [],
        majorConditions: [],
        currentMedications: [],
        surgicalHistory: [],
        emergencyContact: {
          name: '',
          relationship: '',
          phone: user.mobileNumber || '',
        },
        fundingContact: {
          provider: '',
          policyNumber: '',
          tpaHelpdesk: '',
        },
      });
    }

    const completeness = checkProfileCompleteness(profile, user);

    return sendSuccess(
      res,
      {
        user: typeof user.toSafeObject === 'function'
          ? user.toSafeObject()
          : user.toObject({ transform: true }),
        medicalProfile: profile,
        isProfileComplete: completeness.isComplete,
        missingFields: completeness.missingFields,
      },
      'Patient profile retrieved.'
    );
  } catch (error) {
    console.error('getPatientProfile failed:', error.message);
    return sendError(res, 'Unable to retrieve patient profile.', 500);
  }
};

/**
 * PUT /api/patient/profile
 * Update only the authenticated patient's demographics and medical profile.
 */
export const updatePatientMedicalProfile = async (req, res) => {
  if (!requirePatient(req, res)) return;

  const userId = getRequestUserId(req);
  const body = req.body || {};

  const {
    fullName,
    dateOfBirth,
    gender,
    bloodGroup,
    allergies,
    medicalHistory,
    majorConditions,
    currentMedications,
    surgicalHistory,
    emergencyContact,
    fundingContact,
    labReports,
  } = body;

  if (
    fullName !== undefined &&
    (typeof fullName !== 'string' || fullName.trim().length < 2)
  ) {
    return sendError(res, 'Full name must be at least 2 characters long.', 400);
  }

  if (
    dateOfBirth !== undefined &&
    (typeof dateOfBirth !== 'string' ||
      Number.isNaN(Date.parse(dateOfBirth)))
  ) {
    return sendError(res, 'Please provide a valid date of birth.', 400);
  }

  if (
    gender !== undefined &&
    (typeof gender !== 'string' || gender.trim().length > 50)
  ) {
    return sendError(res, 'Please provide a valid gender value.', 400);
  }

  if (
    bloodGroup !== undefined &&
    (typeof bloodGroup !== 'string' || bloodGroup.trim().length === 0)
  ) {
    return sendError(res, 'Please provide a valid blood group.', 400);
  }

  let safeValues;

  try {
    safeValues = {};

    if (allergies !== undefined) {
      safeValues.allergies = cleanStringArray(allergies, 'Allergies');
    }
    if (medicalHistory !== undefined) {
      safeValues.medicalHistory = cleanStringArray(medicalHistory, 'Medical history');
    }
    if (majorConditions !== undefined) {
      safeValues.majorConditions = cleanStringArray(majorConditions, 'Major conditions');
    }
    if (currentMedications !== undefined) {
      safeValues.currentMedications = cleanStringArray(
        currentMedications,
        'Current medications'
      );
    }
    if (surgicalHistory !== undefined) {
      safeValues.surgicalHistory = cleanStringArray(
        surgicalHistory,
        'Surgical history'
      );
    }
    if (emergencyContact !== undefined) {
      safeValues.emergencyContact = cleanContact(emergencyContact);
    }
    if (fundingContact !== undefined) {
      safeValues.fundingContact = cleanFundingContact(fundingContact);
    }

    if (labReports !== undefined) {
      if (!Array.isArray(labReports)) {
        throw new Error('Lab reports must be an array.');
      }

      // This endpoint accepts report metadata only. It does not upload or
      // verify medical documents.
      safeValues.labReports = labReports.slice(0, 50).map((report) => {
        if (!report || typeof report !== 'object' || Array.isArray(report)) {
          throw new Error('Each lab report must be an object.');
        }

        return {
          name: typeof report.name === 'string' ? report.name.trim().slice(0, 150) : '',
          date: typeof report.date === 'string' ? report.date.trim().slice(0, 30) : '',
          hospital:
            typeof report.hospital === 'string'
              ? report.hospital.trim().slice(0, 150)
              : '',
          status:
            typeof report.status === 'string'
              ? report.status.trim().slice(0, 60)
              : 'Not specified',
          notes: typeof report.notes === 'string' ? report.notes.trim().slice(0, 1000) : '',
          isPlaceholderDemo: Boolean(report.isPlaceholderDemo),
        };
      });
    }
  } catch (error) {
    return sendError(res, error.message || 'Invalid medical profile data.', 400);
  }

  if (!isDatabaseReady()) {
    if (config.isProduction) {
      return sendError(res, 'Database unavailable. Medical data was not saved.', 503);
    }

    const previous = decoupledProfiles.get(String(userId)) || {};
    const previousUser = previous.user || req.user;
    const previousProfile = previous.medicalProfile || {};

    const nextUser = {
      ...previousUser,
      ...(fullName !== undefined ? { fullName: fullName.trim() } : {}),
      ...(dateOfBirth !== undefined ? { dateOfBirth } : {}),
      ...(gender !== undefined ? { gender: gender.trim() } : {}),
      isOfficialAadhaarVerified: false,
      identityVerificationDisclaimer: 'Demo verification only — not verified by UIDAI.',
    };

    const nextProfile = {
      ...previousProfile,
      userId,
      ...(bloodGroup !== undefined ? { bloodGroup: bloodGroup.trim() } : {}),
      ...safeValues,
    };

    if (bloodGroup !== undefined) {
      nextProfile.bloodGroupShort =
        bloodGroup === 'Unknown' ? 'Unknown' : bloodGroup.trim().split(/\s+/)[0];
    }

    const completeness = checkProfileCompleteness(nextProfile, nextUser);

    const cached = {
      user: nextUser,
      medicalProfile: nextProfile,
    };

    decoupledProfiles.set(String(userId), cached);

    return sendSuccess(
      res,
      {
        ...cached,
        isProfileComplete: completeness.isComplete,
        missingFields: completeness.missingFields,
        persistence: 'memory_only',
      },
      'Profile updated in development memory only. It is not saved to MongoDB.'
    );
  }

  if (!isValidObjectId(userId)) {
    return sendError(res, 'Invalid authenticated user ID.', 401);
  }

  try {
    const user = await User.findOne({ _id: userId, role: 'patient' });

    if (!user) {
      return sendError(res, 'Patient account not found.', 404);
    }

    if (fullName !== undefined) user.fullName = fullName.trim();
    if (dateOfBirth !== undefined) user.dateOfBirth = dateOfBirth;
    if (gender !== undefined) user.gender = gender.trim();

    await user.save();

    let profile = await EmergencyProfile.findOne({ userId: user._id });

    if (!profile) {
      profile = new EmergencyProfile({
        userId: user._id,
        bloodGroup: 'Unknown',
        emergencyContact: {
          name: '',
          relationship: '',
          phone: user.mobileNumber || '',
        },
      });
    }

    if (bloodGroup !== undefined) {
      profile.bloodGroup = bloodGroup.trim();
      profile.bloodGroupShort =
        bloodGroup === 'Unknown' ? 'Unknown' : bloodGroup.trim().split(/\s+/)[0];
    }

    for (const field of [
      'allergies',
      'medicalHistory',
      'majorConditions',
      'currentMedications',
      'surgicalHistory',
      'emergencyContact',
      'fundingContact',
      'labReports',
    ]) {
      if (safeValues[field] !== undefined) {
        profile[field] = safeValues[field];
      }
    }

    await profile.save();

    const completeness = checkProfileCompleteness(profile, user);

    return sendSuccess(
      res,
      {
        user: typeof user.toSafeObject === 'function'
          ? user.toSafeObject()
          : user.toObject({ transform: true }),
        medicalProfile: profile,
        isProfileComplete: completeness.isComplete,
        missingFields: completeness.missingFields,
      },
      'Medical profile saved successfully.'
    );
  } catch (error) {
    console.error('updatePatientMedicalProfile failed:', error.message);

    if (error?.name === 'ValidationError') {
      return sendError(res, 'Some profile fields were invalid. Please check your entries.', 400);
    }

    return sendError(res, 'Unable to save medical profile.', 500);
  }
};

/**
 * GET /api/patient/audit-trail
 * A patient can see only their own access history.
 */
export const getPatientAuditTrail = async (req, res) => {
  if (!requirePatient(req, res)) return;

  const userId = getRequestUserId(req);
  const requestedPatientId = req.query?.patientId;

  if (
    requestedPatientId &&
    String(requestedPatientId) !== String(userId)
  ) {
    return sendError(
      res,
      'You are not authorized to view another patient’s audit history.',
      403
    );
  }

  if (!isDatabaseReady()) {
    if (config.isProduction) {
      return sendError(res, 'Database unavailable. Audit history cannot be retrieved.', 503);
    }

    const cached = decoupledProfiles.get(String(userId));

    return sendSuccess(
      res,
      cached?.medicalProfile?.auditTrail || [],
      'Only locally cached audit entries are available in development mode.'
    );
  }

  if (!isValidObjectId(userId)) {
    return sendError(res, 'Invalid authenticated user ID.', 401);
  }

  try {
    const profile = await EmergencyProfile.findOne({ userId }).select('auditTrail');

    return sendSuccess(
      res,
      profile?.auditTrail || [],
      'Patient audit history retrieved.'
    );
  } catch (error) {
    console.error('getPatientAuditTrail failed:', error.message);
    return sendError(res, 'Unable to retrieve audit history.', 500);
  }
};

/**
 * POST /api/patient/lab-reports
 * Adds report metadata. This does not upload a real lab report file.
 */
export const addLabReportRecord = async (req, res) => {
  if (!requirePatient(req, res)) return;

  const userId = getRequestUserId(req);
  const body = req.body || {};

  if (typeof body.name !== 'string' || !body.name.trim()) {
    return sendError(res, 'Report name is required.', 400);
  }

  const report = {
    name: body.name.trim().slice(0, 150),
    date: typeof body.date === 'string' && body.date.trim()
      ? body.date.trim().slice(0, 30)
      : new Date().toISOString().slice(0, 10),
    hospital: typeof body.hospital === 'string' && body.hospital.trim()
      ? body.hospital.trim().slice(0, 150)
      : 'Not specified',
    status: typeof body.status === 'string' && body.status.trim()
      ? body.status.trim().slice(0, 60)
      : 'Not specified',
    notes: typeof body.notes === 'string' ? body.notes.trim().slice(0, 1000) : '',
    isPlaceholderDemo: true,
  };

  if (!isDatabaseReady()) {
    if (config.isProduction) {
      return sendError(res, 'Database unavailable. Report metadata was not saved.', 503);
    }

    const cached = decoupledProfiles.get(String(userId)) || {
      user: req.user,
      medicalProfile: { labReports: [] },
    };

    if (!Array.isArray(cached.medicalProfile.labReports)) {
      cached.medicalProfile.labReports = [];
    }

    const reportItem = {
      _id: `demo-${Date.now()}`,
      ...report,
    };

    cached.medicalProfile.labReports.push(reportItem);
    decoupledProfiles.set(String(userId), cached);

    return sendSuccess(
      res,
      { report: reportItem, persistence: 'memory_only' },
      'Report metadata added in development memory only.',
      201
    );
  }

  if (!isValidObjectId(userId)) {
    return sendError(res, 'Invalid authenticated user ID.', 401);
  }

  try {
    const user = await User.findOne({ _id: userId, role: 'patient' });

    if (!user) {
      return sendError(res, 'Patient account not found.', 404);
    }

    let profile = await EmergencyProfile.findOne({ userId });

    if (!profile) {
      profile = new EmergencyProfile({
        userId,
        bloodGroup: 'Unknown',
      });
    }

    profile.labReports.push(report);
    await profile.save();

    const created = profile.labReports[profile.labReports.length - 1];

    return sendSuccess(
      res,
      { report: created },
      'Lab report metadata added. No document file was uploaded.',
      201
    );
  } catch (error) {
    console.error('addLabReportRecord failed:', error.message);

    if (error?.name === 'ValidationError') {
      return sendError(res, 'Invalid report fields.', 400);
    }

    return sendError(res, 'Unable to save report metadata.', 500);
  }
};

/**
 * POST /api/patient/demo-identity-verify
 * Prototype-only simulation. This is not official Aadhaar verification.
 */
export const completeDemoIdentityVerification = async (req, res) => {
  if (!req.user) {
    return sendError(res, 'Authentication required.', 401);
  }

  const userId = getRequestUserId(req);

  if (!isDatabaseReady()) {
    if (config.isProduction) {
      return sendError(res, 'Database unavailable. Verification state was not saved.', 503);
    }

    return sendSuccess(
      res,
      {
        identityVerificationStatus: 'demo_verified',
        isOfficialAadhaarVerified: false,
        identityVerificationDisclaimer: 'Demo verification only — not verified by UIDAI.',
        verificationMethod: 'demo_simulation',
        persisted: false,
      },
      'Demo identity simulation completed. No official Aadhaar verification was performed.'
    );
  }

  if (!isValidObjectId(userId)) {
    return sendError(res, 'Invalid authenticated user ID.', 401);
  }

  try {
    const user = await User.findById(userId);

    if (!user) {
      return sendError(res, 'User account not found.', 404);
    }

    user.identityVerificationStatus = 'demo_verified';
    user.isOfficialAadhaarVerified = false;
    user.verificationMethod = 'demo_simulation';
    user.demoVerificationCompletedAt = new Date();

    await user.save();

    return sendSuccess(
      res,
      {
        user: typeof user.toSafeObject === 'function'
          ? user.toSafeObject()
          : user.toObject({ transform: true }),
        identityVerificationStatus: 'demo_verified',
        isOfficialAadhaarVerified: false,
        identityVerificationDisclaimer: 'Demo verification only — not verified by UIDAI.',
      },
      'Demo identity simulation saved. No official Aadhaar verification was performed.'
    );
  } catch (error) {
    console.error('completeDemoIdentityVerification failed:', error.message);
    return sendError(res, 'Unable to save demo identity status.', 500);
  }
};
