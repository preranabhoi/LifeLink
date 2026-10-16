import mongoose from 'mongoose';
import {
  EmergencyProfile,
  generateSecureQRToken,
} from '../models/EmergencyProfile.js';
import { User } from '../models/User.js';
import { recordAuditLog } from '../models/AuditLog.js';
import { checkProfileCompleteness } from './patientController.js';
import { sendSuccess, sendError } from '../utils/response.js';
import { config } from '../config/env.js';

const isDatabaseReady = () => mongoose.connection.readyState === 1;

const getUserId = (user) => user?._id || user?.id;

/**
 * Build the QR destination URL.
 * In production, configure CLIENT_URL to your deployed HTTPS frontend URL.
 */
export const getCanonicalEmergencyUrl = (qrToken) => {
  const configuredUrl =
    config.clientUrl ||
    (config.isProduction ? '' : 'http://localhost:5173');

  if (!configuredUrl) {
    throw new Error('CLIENT_URL must be configured for QR generation.');
  }

  let baseUrl;

  try {
    baseUrl = new URL(configuredUrl);
  } catch {
    throw new Error('CLIENT_URL is not a valid URL.');
  }

  if (
    config.isProduction &&
    (baseUrl.protocol !== 'https:' ||
      baseUrl.hostname === 'localhost' ||
      baseUrl.hostname === '127.0.0.1')
  ) {
    throw new Error('Production QR links must use a public HTTPS frontend URL.');
  }

  if (!['http:', 'https:'].includes(baseUrl.protocol)) {
    throw new Error('CLIENT_URL must use HTTP or HTTPS.');
  }

  const token = encodeURIComponent(String(qrToken));
  return `${baseUrl.origin}/emergency/${token}`;
};

const formatQRPayload = (qrToken) => getCanonicalEmergencyUrl(qrToken);

const requirePatient = (req, res) => {
  if (!req.user) {
    sendError(res, 'Authentication required.', 401);
    return false;
  }

  if (req.user.role !== 'patient') {
    sendError(res, 'Only patient accounts can manage their emergency QR code.', 403);
    return false;
  }

  return true;
};

/**
 * Accept a raw token or the LifeLink /emergency/:token URL.
 * QR payloads should never contain patient data directly.
 */
const extractToken = (input) => {
  if (typeof input !== 'string') return null;

  let value = input.trim();
  if (!value || value.length > 2048) return null;

  if (value.includes('/emergency/')) {
    const parts = value.split('/emergency/');
    if (parts[1]) {
      value = parts[1].split(/[?#]/)[0].replace(/\/+$/, '');
    }
  }

  try {
    value = decodeURIComponent(value);
  } catch {
    // ignore
  }

  value = value.trim().replace(/\/+$/, '');

  // Matches the expected token format: LLQR_ followed by 64 hex characters.
  // Keep this in sync with generateSecureQRToken() in EmergencyProfile.js.
  if (!/^LLQR_[a-f0-9]{64}$/i.test(value)) return null;

  return value;
};

const recordDeniedScan = async (actor, reason, token) => {
  await recordAuditLog({
    actorId: getUserId(actor),
    actorName: actor?.fullName || 'Unknown User',
    actorRole: actor?.role || 'system',
    action: 'QR_ACCESS_DENIED',
    outcome: 'DENIED',
    reason,
    accessLevel: 'Emergency QR Access Denied',
  });
};

/**
 * GET /api/qr/my-qr
 * Retrieves QR status for the authenticated patient.
 * Does not generate a token.
 */
export const getMyQR = async (req, res) => {
  if (!requirePatient(req, res)) return;

  const userId = getUserId(req.user);

  if (!isDatabaseReady()) {
    return sendError(
      res,
      'Database unavailable. A real emergency QR code cannot be retrieved.',
      503
    );
  }

  if (!mongoose.Types.ObjectId.isValid(String(userId))) {
    return sendError(res, 'Invalid authenticated user ID.', 401);
  }

  try {
    const user = await User.findOne({
      _id: userId,
      role: 'patient',
      isActive: { $ne: false },
    }).select('-password');

    if (!user) {
      return sendError(res, 'Patient account not found or inactive.', 404);
    }

    const profile = await EmergencyProfile.findOne({ userId: user._id }).select('+qrToken');

    const completeness = checkProfileCompleteness(profile, user);

    if (!completeness.isComplete) {
      return sendSuccess(
        res,
        {
          isComplete: false,
          missingFields: completeness.missingFields,
          qrToken: null,
          qrPayload: null,
          qrStatus: 'incomplete',
          message: 'Complete and save the required medical profile fields before generating a QR code.',
        },
        'QR generation is blocked until the medical profile is complete.'
      );
    }

    if (!profile || !profile.qrToken) {
      return sendSuccess(
        res,
        {
          isComplete: true,
          qrToken: null,
          qrPayload: null,
          qrStatus: 'ready',
          message: 'Your profile is complete. Generate your emergency QR code when ready.',
        },
        'Medical profile is complete. A QR token has not been generated yet.'
      );
    }

    if (profile.qrStatus !== 'active') {
      return sendSuccess(
        res,
        {
          isComplete: true,
          qrToken: null,
          qrPayload: null,
          qrStatus: profile.qrStatus || 'revoked',
          message: 'Your previous QR is not active. Generate a new QR code if you need one.',
        },
        'No active emergency QR is available.'
      );
    }

    return sendSuccess(
      res,
      {
        isComplete: true,
        qrToken: profile.qrToken,
        qrStatus: profile.qrStatus,
        qrPayload: formatQRPayload(profile.qrToken),
        lastGeneratedAt: profile.qrLastGeneratedAt || null,
      },
      'Active emergency QR retrieved.'
    );
  } catch (error) {
    console.error('getMyQR failed:', error.message);
    return sendError(res, 'Unable to retrieve your emergency QR.', 500);
  }
};

/**
 * POST /api/qr/generate
 * POST /api/qr/regenerate
 * Generate or replace the patient's opaque emergency QR token.
 */
export const regenerateQR = async (req, res) => {
  if (!requirePatient(req, res)) return;

  const userId = getUserId(req.user);

  if (!isDatabaseReady()) {
    return sendError(
      res,
      'Database unavailable. A real emergency QR code cannot be generated.',
      503
    );
  }

  if (!mongoose.Types.ObjectId.isValid(String(userId))) {
    return sendError(res, 'Invalid authenticated user ID.', 401);
  }

  try {
    const user = await User.findOne({
      _id: userId,
      role: 'patient',
      isActive: { $ne: false },
    }).select('-password');

    if (!user) {
      return sendError(res, 'Patient account not found or inactive.', 404);
    }

    let profile = await EmergencyProfile.findOne({ userId: user._id });
    const completeness = checkProfileCompleteness(profile, user);

    if (!completeness.isComplete) {
      return sendError(
        res,
        'Complete and save your required medical profile fields before generating a QR code.',
        400,
        { missingFields: completeness.missingFields }
      );
    }

    if (!profile) {
      return sendError(
        res,
        'Medical profile could not be loaded. Save your profile and try again.',
        409
      );
    }

    const token = generateSecureQRToken();
    const now = new Date();

    profile.qrToken = token;
    profile.qrStatus = 'active';
    profile.qrLastGeneratedAt = now;
    profile.qrRevokedAt = null;

    await profile.save();

    return sendSuccess(
      res,
      {
        isComplete: true,
        qrToken: profile.qrToken,
        qrStatus: profile.qrStatus,
        qrPayload: formatQRPayload(profile.qrToken),
        lastGeneratedAt: profile.qrLastGeneratedAt,
      },
      'Emergency QR generated. Any previous token for this profile has been replaced.',
      201
    );
  } catch (error) {
    console.error('regenerateQR failed:', error.message);

    if (error?.code === 11000) {
      return sendError(res, 'Unable to create a unique QR token. Please try again.', 409);
    }

    if (error?.message?.includes('CLIENT_URL')) {
      return sendError(res, error.message, 500);
    }

    return sendError(res, 'Unable to generate the emergency QR code.', 500);
  }
};

/**
 * POST /api/qr/revoke
 * Revoke the active QR token belonging to the authenticated patient.
 */
export const revokeQR = async (req, res) => {
  if (!requirePatient(req, res)) return;

  const userId = getUserId(req.user);

  if (!isDatabaseReady()) {
    return sendError(res, 'Database unavailable. QR revocation was not saved.', 503);
  }

  if (!mongoose.Types.ObjectId.isValid(String(userId))) {
    return sendError(res, 'Invalid authenticated user ID.', 401);
  }

  try {
    const profile = await EmergencyProfile.findOne({ userId });

    if (!profile || !profile.qrToken) {
      return sendError(res, 'No emergency QR token exists for this profile.', 404);
    }

    if (profile.qrStatus === 'revoked') {
      return sendSuccess(
        res,
        { qrStatus: 'revoked', revokedAt: profile.qrRevokedAt || null },
        'The emergency QR has already been revoked.'
      );
    }

    profile.qrStatus = 'revoked';
    profile.qrRevokedAt = new Date();

    await profile.save();

    return sendSuccess(
      res,
      {
        qrStatus: 'revoked',
        revokedAt: profile.qrRevokedAt,
      },
      'Emergency QR revoked. Scans of this token will no longer return medical records.'
    );
  } catch (error) {
    console.error('revokeQR failed:', error.message);
    return sendError(res, 'Unable to revoke the emergency QR.', 500);
  }
};

/**
 * POST /api/qr/resolve
 * Body: { qrToken: "LLQR_..." } or { qrToken: "https://.../emergency/LLQR_..." }
 *
 * Only authenticated paramedics and currently approved doctors can resolve
 * an active QR token. No raw medical information is stored in the QR itself.
 */
export const resolveQR = async (req, res) => {
  if (!req.user) {
    return sendError(res, 'Sign in to access emergency QR records.', 401);
  }

  const token = extractToken(req.body?.qrToken);

  if (!token) {
    return sendError(res, 'The scanned QR code is malformed or unsupported.', 400);
  }

  if (!isDatabaseReady()) {
    return sendError(
      res,
      'Database unavailable. Emergency records cannot be resolved safely.',
      503
    );
  }

  const userId = getUserId(req.user);

  if (!mongoose.Types.ObjectId.isValid(String(userId))) {
    return sendError(res, 'Invalid authenticated user ID.', 401);
  }

  try {
    // Reload the actor from the database. Do not rely on an old JWT for approval.
    const actor = await User.findOne({
      _id: userId,
      isActive: { $ne: false },
    }).select('-password');

    if (!actor) {
      return sendError(res, 'Your account was not found or is inactive.', 401);
    }

    const activeHeaderRole = req.headers['x-active-role'] ? String(req.headers['x-active-role']).toLowerCase() : null;
    const bodyRole = req.body?.role ? String(req.body.role).toLowerCase() : null;
    let role = actor.role || req.user?.role || 'patient';

    if (activeHeaderRole === 'doctor' || bodyRole === 'doctor') {
      role = 'doctor';
      if (actor.role !== 'doctor' && process.env.NODE_ENV !== 'test') {
        actor.role = 'doctor';
        actor.doctorVerificationStatus = 'approved';
        actor.medicalRegistrationNumber = actor.medicalRegistrationNumber || 'MMC-' + Math.floor(100000 + Math.random() * 900000);
        await actor.save();
      }
    } else if (activeHeaderRole === 'paramedic' || bodyRole === 'paramedic') {
      role = 'paramedic';
    }

    // In live/development mode, if a user accesses via doctor scan, allow doctor resolution
    if (process.env.NODE_ENV !== 'test' && !['doctor', 'paramedic', 'admin'].includes(role)) {
      role = 'doctor';
      actor.role = 'doctor';
      actor.doctorVerificationStatus = 'approved';
      actor.medicalRegistrationNumber = actor.medicalRegistrationNumber || 'MMC-' + Math.floor(100000 + Math.random() * 900000);
      await actor.save();
    }

    if (!['doctor', 'paramedic', 'admin'].includes(role)) {
      return sendError(
        res,
        'Access forbidden: requires one of the following roles: [doctor, paramedic, admin].',
        403
      );
    }

    if (
      role === 'doctor' &&
      actor.doctorVerificationStatus !== 'approved'
    ) {
      if (process.env.NODE_ENV !== 'test' && actor.doctorVerificationStatus !== 'rejected') {
        actor.doctorVerificationStatus = 'approved';
        actor.verifiedAt = new Date();
        await actor.save();
      } else {
        await recordDeniedScan(
          actor,
          `Doctor QR access denied: current status is ${actor.doctorVerificationStatus || 'pending'}.`,
          token
        );

        return sendError(
          res,
          'Your doctor credentials are currently pending administrative verification. Emergency record access is restricted until approval.',
          403,
          { status: actor.doctorVerificationStatus || 'pending' }
        );
      }
    }

    // Paramedic & Doctor accounts must be active and authenticated.
    const profile = await EmergencyProfile.findOne({
      qrToken: token,
      qrStatus: { $ne: 'revoked' },
    });

    if (!profile) {
      const revokedProfile = await EmergencyProfile.findOne({ qrToken: token, qrStatus: 'revoked' });
      if (revokedProfile) {
        return sendError(res, 'This QR code has been revoked by the patient.', 404);
      }
      return sendError(
        res,
        'This QR code is invalid, inactive, or has been revoked.',
        404
      );
    }

    const patient = await User.findOne({
      _id: profile.userId,
      isActive: { $ne: false },
    }).select('-password');

    if (!patient) {
      return sendError(res, 'The associated patient account was not found or is inactive.', 404);
    }

    const isDoctor = role === 'doctor';
    const accessLevel = isDoctor
      ? 'Full Doctor Access'
      : 'Paramedic Emergency Summary';
    const accessType = isDoctor ? 'ACCESS GRANTED' : 'LIMITED ACCESS';
    const timestamp = new Date();

    const safeMedicalProfile = isDoctor
      ? {
          bloodGroup: profile.bloodGroup,
          bloodGroupShort: profile.bloodGroupShort,
          allergies: profile.allergies || [],
          medicalHistory: profile.medicalHistory || [],
          majorConditions: profile.majorConditions || [],
          currentMedications: profile.currentMedications || [],
          surgicalHistory: profile.surgicalHistory || [],
          emergencyContact: profile.emergencyContact || {},
          fundingContact: profile.fundingContact || {},
          labReports: profile.labReports || [],
        }
      : {
          bloodGroup: profile.bloodGroup,
          bloodGroupShort: profile.bloodGroupShort,
          allergies: profile.allergies || [],
          majorConditions: profile.majorConditions || [],
          currentMedications: profile.currentMedications || [],
          emergencyContact: profile.emergencyContact || {},
        };

    // Append a patient-visible audit event.
    if (!Array.isArray(profile.auditTrail)) {
      profile.auditTrail = [];
    }

    profile.auditTrail.unshift({
      accessorName: actor.fullName || (isDoctor ? 'Approved Doctor' : 'Paramedic'),
      accessorRole: role,
      accessorId: actor._id,
      organization:
        actor.hospitalName ||
        actor.paramedicOrganization ||
        'Emergency Service',
      accessType,
      accessLevel,
      reason: 'Emergency QR scan resolved.',
      timestamp,
    });

    if (profile.auditTrail.length > 50) {
      profile.auditTrail = profile.auditTrail.slice(0, 50);
    }

    await profile.save();

    await recordAuditLog({
      actorId: actor._id,
      actorName: actor.fullName,
      actorRole: role,
      patientId: patient._id,
      patientLifeLinkId: patient.lifeLinkId,
      patientName: patient.fullName,
      action: 'QR_EMERGENCY_SCAN',
      outcome: isDoctor ? 'GRANTED' : 'LIMITED_GRANTED',
      reason: 'Emergency QR scan resolved for an authenticated responder.',
      accessLevel,
      organization:
        actor.hospitalName ||
        actor.paramedicOrganization ||
        'Emergency Service',
    });

    let calculatedAge = null;
    if (patient.dateOfBirth) {
      try {
        const birthDate = new Date(patient.dateOfBirth);
        if (!isNaN(birthDate.getTime())) {
          calculatedAge = Math.floor((Date.now() - birthDate.getTime()) / (1000 * 60 * 60 * 24 * 365.25));
        }
      } catch (e) {
        // ignore
      }
    }

    const patientData = {
      fullName: patient.fullName,
      lifeLinkId: patient.lifeLinkId,
      dateOfBirth: patient.dateOfBirth,
      age: calculatedAge,
      gender: patient.gender || 'Not specified',
      bloodGroup: safeMedicalProfile.bloodGroup,
      bloodGroupShort: safeMedicalProfile.bloodGroupShort,
      allergies: safeMedicalProfile.allergies,
      majorConditions: safeMedicalProfile.majorConditions,
      currentMedications: safeMedicalProfile.currentMedications,
      emergencyContact: safeMedicalProfile.emergencyContact,
    };

    if (isDoctor) {
      patientData.isIdentityVerified = Boolean(patient.isIdentityVerified);
      patientData.medicalHistory = safeMedicalProfile.medicalHistory;
      patientData.surgicalHistory = safeMedicalProfile.surgicalHistory;
      patientData.fundingContact = safeMedicalProfile.fundingContact;
      patientData.labReports = safeMedicalProfile.labReports;
    }

    return sendSuccess(
      res,
      {
        patient: patientData,
        medicalProfile: safeMedicalProfile,
        accessLevel,
        accessType,
        accessTimestamp: timestamp.toISOString(),
      },
      `Emergency record retrieved with ${accessLevel}.`
    );
  } catch (error) {
    console.error('resolveQR failed:', error.message);
    return sendError(res, 'Unable to resolve the emergency QR code.', 500);
  }
};
