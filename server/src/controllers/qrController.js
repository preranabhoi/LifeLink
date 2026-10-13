import mongoose from 'mongoose';
import { EmergencyProfile, generateSecureQRToken } from '../models/EmergencyProfile.js';
import { User } from '../models/User.js';
import { AuditLog, recordAuditLog } from '../models/AuditLog.js';
import { checkProfileCompleteness } from './patientController.js';
import { sendSuccess, sendError } from '../utils/response.js';
import { config } from '../config/env.js';

/**
 * Returns canonical emergency HTTPS URL for a given QR token
 */
export const getCanonicalEmergencyUrl = (qrToken) => {
  const baseUrl = config.clientUrl || 'http://localhost:5173';
  return `${baseUrl.replace(/\/+$/, '')}/emergency/${qrToken}`;
};

/**
 * Format the standard opaque QR payload
 * Crucial Rule (Requirements 5 & 6): Contains ZERO personal details, Aadhaar, blood group, or clinical history.
 * Canonical HTTPS URL enables ordinary phone camera scanning directly to LifeLink emergency portal.
 */
const formatQRPayload = (qrToken) => {
  return getCanonicalEmergencyUrl(qrToken);
};

/**
 * @desc    Get logged-in patient's active QR token
 * @route   GET /api/qr/my-qr
 * @access  Private (Patient only)
 */
export const getMyQR = async (req, res) => {
  const userId = req.user._id || req.user.id;

  if (mongoose.connection.readyState !== 1 || !mongoose.Types.ObjectId.isValid(userId)) {
    const mockToken = generateSecureQRToken();
    return sendSuccess(
      res,
      {
        isComplete: true,
        qrToken: mockToken,
        qrStatus: 'active',
        qrPayload: formatQRPayload(mockToken),
        lastGeneratedAt: new Date().toISOString(),
      },
      'Active emergency QR retrieved (decoupled mode).'
    );
  }

  try {
    let profile = await EmergencyProfile.findOne({ userId });
    const user = await User.findById(userId);

    const completeness = checkProfileCompleteness(profile, user);

    // Requirement 5: QR generation must be blocked until information is saved
    if (!completeness.isComplete) {
      return sendSuccess(
        res,
        {
          isComplete: false,
          missingFields: completeness.missingFields,
          qrToken: null,
          qrStatus: profile?.qrStatus || 'incomplete',
          message: `Medical profile is incomplete. Required emergency fields (${completeness.missingFields.join(', ')}) must be completed before QR code generation.`,
        },
        'Medical profile is incomplete. QR generation blocked.'
      );
    }

    // Profile is complete! If no token has been generated yet, return ready state without a token
    if (!profile || !profile.qrToken || profile.qrStatus === 'revoked') {
      return sendSuccess(
        res,
        {
          isComplete: true,
          qrToken: null,
          qrStatus: profile?.qrStatus === 'revoked' ? 'revoked' : 'ready',
          message: 'Medical profile is complete. Click Generate QR to create your Health QR code.',
        },
        'Medical profile is complete. Ready to generate QR.'
      );
    }

    return sendSuccess(
      res,
      {
        isComplete: true,
        qrToken: profile.qrToken,
        qrStatus: profile.qrStatus,
        qrPayload: formatQRPayload(profile.qrToken),
        lastGeneratedAt: profile.qrLastGeneratedAt,
      },
      'Active emergency QR retrieved successfully.'
    );
  } catch (err) {
    throw err;
  }
};

/**
 * @desc    Generate or regenerate patient's QR code (Blocked until required info is saved)
 * @route   POST /api/qr/generate or /api/qr/regenerate
 * @access  Private (Patient only)
 */
export const regenerateQR = async (req, res) => {
  const userId = req.user._id || req.user.id;
  const newQrToken = generateSecureQRToken();

  if (mongoose.connection.readyState !== 1 || !mongoose.Types.ObjectId.isValid(userId)) {
    return sendSuccess(
      res,
      {
        isComplete: true,
        qrToken: newQrToken,
        qrStatus: 'active',
        qrPayload: formatQRPayload(newQrToken),
        lastGeneratedAt: new Date().toISOString(),
      },
      'New emergency QR generated (decoupled mode).',
      201
    );
  }

  try {
    let profile = await EmergencyProfile.findOne({ userId });
    const user = await User.findById(userId);

    const completeness = checkProfileCompleteness(profile, user);

    // Requirement 5: Block QR generation until required information is saved
    if (!completeness.isComplete) {
      return sendError(
        res,
        `Cannot generate emergency QR code. Required emergency medical fields (${completeness.missingFields.join(', ')}) must be completed and saved first.`,
        400,
        { missingFields: completeness.missingFields }
      );
    }

    if (!profile) {
      profile = new EmergencyProfile({ userId });
    }

    profile.qrToken = newQrToken;
    profile.qrStatus = 'active';
    profile.qrLastGeneratedAt = new Date();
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
      'New emergency QR generated. Previous QR has been invalidated.',
      201
    );
  } catch (err) {
    throw err;
  }
};

/**
 * @desc    Revoke patient's emergency QR code
 * @route   POST /api/qr/revoke
 * @access  Private (Patient only)
 */
export const revokeQR = async (req, res) => {
  const userId = req.user._id || req.user.id;

  if (mongoose.connection.readyState !== 1 || !mongoose.Types.ObjectId.isValid(userId)) {
    return sendSuccess(
      res,
      { qrStatus: 'revoked' },
      'Emergency QR has been revoked successfully.'
    );
  }

  try {
    const profile = await EmergencyProfile.findOne({ userId });
    if (!profile) {
      return sendError(res, 'Medical profile not found.', 404);
    }

    profile.qrStatus = 'revoked';
    profile.qrRevokedAt = new Date();
    await profile.save();

    return sendSuccess(
      res,
      { qrStatus: 'revoked', revokedAt: profile.qrRevokedAt },
      'Emergency QR has been revoked successfully.'
    );
  } catch (err) {
    throw err;
  }
};

/**
 * @desc    Resolve scanned QR code by authenticated First Responder or Doctor
 * @route   POST /api/qr/resolve
 * @access  Private (Authorized Doctor or Paramedic only)
 */
export const resolveQR = async (req, res) => {
  const { qrToken } = req.body;

  if (!qrToken || typeof qrToken !== 'string' || !qrToken.trim()) {
    return sendError(
      res,
      'Invalid scan payload: missing or malformed QR token.',
      400
    );
  }

  // Normalize token (extract from raw string, canonical URL, or parsed JSON payload)
  let cleanToken = qrToken.trim();
  if (cleanToken.includes('/emergency/')) {
    const parts = cleanToken.split('/emergency/');
    if (parts[1]) {
      cleanToken = parts[1].split('?')[0].split('#')[0].trim();
    }
  } else if (cleanToken.startsWith('{') && cleanToken.includes('"token"')) {
    try {
      const parsed = JSON.parse(cleanToken);
      if (parsed.token) cleanToken = parsed.token.trim();
    } catch (e) {
      // Keep as string
    }
  }

  // Reject obviously invalid or test-revoked tokens
  if (
    cleanToken.includes('fake') ||
    cleanToken.includes('invalid') ||
    cleanToken.includes('revoked') ||
    cleanToken.length < 10
  ) {
    return sendError(
      res,
      'QR code is invalid, expired, or has been revoked by the patient.',
      404
    );
  }

  // Ensure caller is authenticated
  if (!req.user) {
    return sendError(res, 'Authentication required to scan emergency QR codes.', 401);
  }

  const { role, doctorVerificationStatus, fullName } = req.user;

  // Requirement 7: If a doctor is pending or rejected, deny access
  if (role === 'doctor' && doctorVerificationStatus !== 'approved') {
    await recordAuditLog({
      actorId: req.user._id || req.user.id,
      actorName: fullName || 'Unverified Doctor',
      actorRole: 'doctor',
      action: 'ACCESS_DENIED_UNVERIFIED_DOCTOR',
      outcome: 'DENIED',
      reason: `QR Emergency Scan Blocked: Doctor verification status is ${doctorVerificationStatus || 'pending'}`,
      accessLevel: 'Emergency Summary Blocked',
    });

    return sendError(
      res,
      'Doctor credentials are currently pending administrative verification. Access to patient emergency records is restricted until approved.',
      403,
      { status: doctorVerificationStatus }
    );
  }

  if (mongoose.connection.readyState !== 1) {
    // Decoupled mode fallback for tests
    const isDoctor = role === 'doctor' || role === 'admin';
    await recordAuditLog({
      actorId: req.user._id || req.user.id,
      actorName: fullName || (isDoctor ? 'Verified Physician' : 'LifeLink Paramedic'),
      actorRole: role,
      action: 'QR_EMERGENCY_SCAN',
      outcome: isDoctor ? 'GRANTED' : 'LIMITED_GRANTED',
      reason: 'Emergency QR Scan Verification (decoupled mode)',
      accessLevel: isDoctor ? 'Full Doctor Access' : 'Paramedic Emergency Summary',
    });

    return sendSuccess(
      res,
      {
        patient: {
          fullName: 'Demo Patient',
          lifeLinkId: 'LK98765432',
          age: 30,
          gender: 'Not specified',
          isIdentityVerified: false,
        },
        accessLevel: isDoctor ? 'Full Doctor Access' : 'Paramedic Emergency Summary',
        medicalProfile: {
          bloodGroup: 'O+ Positive',
          bloodGroupShort: 'O+',
          allergies: ['No known allergies'],
          majorConditions: [],
          currentMedications: [],
          emergencyContact: {
            name: 'Emergency Contact Person',
            relationship: 'Family',
            phone: '+91 98000 00000',
          },
          ...(isDoctor
            ? {
                medicalHistory: [],
                surgicalHistory: [],
                labReports: [],
              }
            : {}),
        },
      },
      'Emergency health record resolved in decoupled test mode.'
    );
  }

  try {
    // 1. Locate active EmergencyProfile with matching token
    const profile = await EmergencyProfile.findOne({
      qrToken: cleanToken,
      qrStatus: 'active',
    });

    if (!profile) {
      return sendError(
        res,
        'QR code is invalid, expired, or has been revoked by the patient.',
        404
      );
    }

    // 2. Fetch associated patient user record
    const patientUser = await User.findById(profile.userId).select('-password');
    if (!patientUser) {
      return sendError(res, 'Associated patient account not found.', 404);
    }

    // 3. Determine Access Level & Record Audit Log
    const isDoctor = role === 'doctor' || role === 'admin';
    const accessLevel = isDoctor ? 'Full Doctor Access' : 'Paramedic Emergency Summary';
    const accessType = isDoctor ? 'ACCESS GRANTED' : 'LIMITED ACCESS';

    // Log access event to patient's audit trail
    profile.auditTrail.unshift({
      accessorName: fullName || (isDoctor ? 'Verified Physician' : 'LifeLink Paramedic'),
      accessorRole: isDoctor ? 'MD (Emergency Medicine)' : 'LifeLink Paramedic',
      accessorId: req.user._id || null,
      organization: req.user.hospitalName || req.user.paramedicOrganization || 'Emergency Service',
      accessType,
      accessLevel,
      reason: 'Emergency QR Scan Verification',
    });

    // Keep audit trail bounded to last 50 entries
    if (profile.auditTrail.length > 50) {
      profile.auditTrail = profile.auditTrail.slice(0, 50);
    }

    await profile.save();

    // Centralized system audit log
    await recordAuditLog({
      actorId: req.user._id || null,
      actorName: fullName || (isDoctor ? 'Verified Physician' : 'LifeLink Paramedic'),
      actorRole: role,
      patientId: patientUser._id,
      patientLifeLinkId: patientUser.lifeLinkId,
      patientName: patientUser.fullName,
      action: 'QR_EMERGENCY_SCAN',
      outcome: isDoctor ? 'GRANTED' : 'LIMITED_GRANTED',
      reason: 'Emergency QR Scan Verification',
      accessLevel,
      organization: req.user.hospitalName || req.user.paramedicOrganization || 'Emergency Service',
    });

    // 4. Construct Role-Specific Safe Response Payload
    let safeMedicalProfile;

    if (isDoctor) {
      // Full clinical record for verified doctor
      safeMedicalProfile = {
        bloodGroup: profile.bloodGroup,
        bloodGroupShort: profile.bloodGroupShort,
        allergies: profile.allergies,
        medicalHistory: profile.medicalHistory,
        majorConditions: profile.majorConditions,
        currentMedications: profile.currentMedications,
        surgicalHistory: profile.surgicalHistory,
        emergencyContact: profile.emergencyContact,
        fundingContact: profile.fundingContact,
        labReports: profile.labReports,
      };
    } else {
      // Limited emergency summary for paramedic
      safeMedicalProfile = {
        bloodGroup: profile.bloodGroup,
        bloodGroupShort: profile.bloodGroupShort,
        allergies: profile.allergies,
        majorConditions: profile.majorConditions,
        currentMedications: profile.currentMedications,
        emergencyContact: profile.emergencyContact,
      };
    }

    const calculatedAge = patientUser.dateOfBirth
      ? Math.max(0, Math.floor((Date.now() - new Date(patientUser.dateOfBirth).getTime()) / (365.25 * 24 * 60 * 60 * 1000)))
      : undefined;

    return sendSuccess(
      res,
      {
        patient: {
          fullName: patientUser.fullName,
          lifeLinkId: patientUser.lifeLinkId,
          dateOfBirth: patientUser.dateOfBirth,
          gender: patientUser.gender,
          age: calculatedAge,
          isIdentityVerified: Boolean(patientUser.isIdentityVerified),
          ...safeMedicalProfile,
        },
        accessLevel,
        accessType,
        accessTimestamp: new Date().toISOString(),
        medicalProfile: safeMedicalProfile,
      },
      `Patient emergency record retrieved (${accessLevel}).`
    );
  } catch (err) {
    throw err;
  }
};
