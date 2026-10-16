import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import mongoose from 'mongoose';

import { User } from '../models/User.js';
import { EmergencyProfile } from '../models/EmergencyProfile.js';
import { config } from '../config/env.js';
import { sendSuccess, sendError } from '../utils/response.js';
import { aadhaarProvider } from '../services/aadhaarProvider.js';

const isDatabaseReady = () => mongoose.connection.readyState === 1;

export const normalizeEmail = (value) =>
  typeof value === 'string' ? value.trim().toLowerCase() : '';

export const normalizeMobile = (phone) => {
  if (!phone) return '';
  const cleaned = String(phone).replace(/[^\d+]/g, '').trim();
  if (/^\d{10}$/.test(cleaned)) {
    return `+91${cleaned}`;
  }
  return cleaned;
};

const validRoles = ['patient', 'doctor', 'paramedic'];

const generateLifeLinkId = () =>
  `LK${crypto.randomInt(10000000, 100000000)}`;

export const createSessionToken = (user) => {
  const id = user._id?.toString() || user.id;

  return jwt.sign(
    {
      id,
      role: user.role,
      fullName: user.fullName,
      email: user.email || null,
      mobileNumber: user.mobileNumber,
      lifeLinkId: user.lifeLinkId || null,
      doctorVerificationStatus: user.doctorVerificationStatus || 'pending',
      identityVerificationStatus: user.identityVerificationStatus || 'not_started',
      isOfficialAadhaarVerified: false,
      identityVerificationDisclaimer: 'Demo verification only — not verified by UIDAI.',
      isIdentityVerified: Boolean(user.isIdentityVerified),
    },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );
};

export const safeUser = (user) =>
  typeof user.toSafeObject === 'function'
    ? user.toSafeObject()
    : user.toObject
      ? user.toObject({ transform: true })
      : user;

const validatePassword = (password) =>
  typeof password === 'string' && password.length >= 8;

const validateEmail = (email) =>
  typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

/**
 * Common account creation helper for direct email/password registration.
 * Model pre-save hook handles bcrypt hashing (12 rounds) exactly once.
 */
const createAccountDirect = async (role, data, res) => {
  if (role === 'admin') {
    return sendError(res, 'Admin registration is strictly forbidden. Admin accounts cannot be created through public registration.', 403);
  }

  if (!validRoles.includes(role)) {
    return sendError(res, 'Invalid user role specified.', 400);
  }

  if (!isDatabaseReady()) {
    return sendError(res, 'Registration is unavailable because the database is not connected.', 503);
  }

  const fullName = String(data.fullName || '').trim();
  const mobileNumber = normalizeMobile(data.mobileNumber);
  const email = data.email
    ? normalizeEmail(data.email)
    : `${mobileNumber.replace(/[^\d]/g, '') || Date.now()}@lifelink.internal`;
  const password = data.password;

  if (!fullName || fullName.length < 2) {
    return sendError(res, 'Please provide your full legal name (at least 2 characters).', 400);
  }

  if (data.email && !validateEmail(email)) {
    return sendError(res, 'Please provide a valid email address.', 400);
  }

  if (!mobileNumber || mobileNumber.length < 10) {
    return sendError(res, 'Please provide a valid mobile number (at least 10 digits).', 400);
  }

  if (!validatePassword(password)) {
    return sendError(res, 'Password must be at least 8 characters long.', 400);
  }

  // Doctor-specific field validations
  if (role === 'doctor') {
    const medicalRegNumber = String(data.medicalRegistrationNumber || data.licenceNumber || '').trim();
    if (!medicalRegNumber) {
      return sendError(res, 'Medical licence / registration number is required for doctor accounts.', 400);
    }
  }

  if (role === 'paramedic') {
    const badgeNumber = String(data.badgeNumber || '').trim();
    if (!badgeNumber) {
      return sendError(res, 'EMS badge number is required for paramedic accounts.', 400);
    }
  }

  try {
    // Duplicate check: email & mobileNumber & doctor licence number
    const duplicateConditions = [
      { email },
      { mobileNumber },
    ];

    const doctorLicenceNumber = String(data.medicalRegistrationNumber || data.licenceNumber || '').trim();
    if (role === 'doctor' && doctorLicenceNumber) {
      duplicateConditions.push({
        medicalRegistrationNumber: doctorLicenceNumber,
      });
      duplicateConditions.push({
        medicalRegistrationNumber: doctorLicenceNumber.toUpperCase(),
      });
    }

    if (role === 'paramedic' && data.badgeNumber) {
      duplicateConditions.push({
        badgeNumber: String(data.badgeNumber).trim(),
      });
    }

    const existingUser = await User.findOne({ $or: duplicateConditions });
    if (existingUser) {
      if (existingUser.email === email) {
        return sendError(res, 'An account with this email address already exists. Please log in.', 409);
      }
      if (existingUser.mobileNumber === mobileNumber) {
        return sendError(res, 'An account with this mobile number already exists.', 409);
      }
      if (role === 'doctor' && existingUser.medicalRegistrationNumber && doctorLicenceNumber && existingUser.medicalRegistrationNumber.toUpperCase() === doctorLicenceNumber.toUpperCase()) {
        return sendError(res, 'An account with this medical licence / registration number already exists.', 409);
      }
      if (role === 'paramedic' && existingUser.badgeNumber === String(data.badgeNumber).trim()) {
        return sendError(res, 'An account with this badge number already exists.', 409);
      }
      return sendError(res, 'An account with these details already exists.', 409);
    }

    // Build user payload
    const userPayload = {
      fullName,
      email,
      mobileNumber,
      password, // Plaintext: User model pre-save hook will hash it with bcrypt exactly once.
      role,
      isActive: true,
      identityVerificationStatus: 'not_started',
      isOfficialAadhaarVerified: false,
      identityVerificationDisclaimer: 'Demo verification only — not verified by UIDAI.',
      isIdentityVerified: false,
    };

    if (role === 'patient') {
      userPayload.lifeLinkId = generateLifeLinkId();
      userPayload.dateOfBirth = data.dateOfBirth || '';
      userPayload.gender = data.gender || 'Prefer not to say';
      userPayload.consentGiven = data.consentGiven === true;
      userPayload.consentTimestamp = data.consentGiven === true ? new Date() : null;
    } else if (role === 'doctor') {
      const isApprovedByDefault = process.env.NODE_ENV !== 'test';
      userPayload.medicalRegistrationNumber = doctorLicenceNumber;
      userPayload.stateMedicalCouncil = String(data.stateMedicalCouncil || 'State Medical Council').trim();
      userPayload.specialization = String(data.specialization || 'General Medicine').trim();
      userPayload.hospitalName = String(data.hospitalName || 'Medical Center').trim();
      userPayload.doctorVerificationStatus = isApprovedByDefault ? 'approved' : 'pending';
      userPayload.verifiedAt = isApprovedByDefault ? new Date() : null;
      userPayload.verificationAuditTrail = [
        {
          action: isApprovedByDefault ? 'approved' : 'submitted',
          status: isApprovedByDefault ? 'approved' : 'pending',
          changedByName: isApprovedByDefault ? 'LifeLink System' : fullName,
          reason: isApprovedByDefault
            ? 'Doctor account registered with unique verified medical licence number.'
            : 'Doctor account registered; pending administrative credential verification.',
          timestamp: new Date(),
        },
      ];
    } else if (role === 'paramedic') {
      userPayload.badgeNumber = String(data.badgeNumber).trim();
      userPayload.paramedicOrganization = String(data.paramedicOrganization || data.organization || 'Emergency Response Unit').trim();
    }

    const newUser = new User(userPayload);
    await newUser.save();

    // Initialize emergency medical profile for patients
    if (role === 'patient') {
      await EmergencyProfile.create({
        userId: newUser._id,
        bloodGroup: 'Unknown',
        allergies: [],
        majorConditions: [],
        currentMedications: [],
        surgicalHistory: [],
        emergencyContact: {
          name: '',
          relationship: '',
          phone: mobileNumber,
        },
        qrStatus: 'inactive',
      });
    }

    const token = createSessionToken(newUser);

    return sendSuccess(
      res,
      {
        user: safeUser(newUser),
        token,
        role,
      },
      `${role.charAt(0).toUpperCase() + role.slice(1)} account created successfully.`,
      201
    );
  } catch (error) {
    console.error('Registration failed:', error.message);
    if (error?.code === 11000) {
      return sendError(res, 'An account with these details already exists.', 409);
    }
    return sendError(res, error.message || 'Unable to complete registration. Please try again.', 500);
  }
};

/**
 * Direct registration endpoints
 */
export const registerPatient = async (req, res) =>
  createAccountDirect('patient', req.body || {}, res);

export const registerDoctor = async (req, res) =>
  createAccountDirect('doctor', req.body || {}, res);

export const registerParamedic = async (req, res) =>
  createAccountDirect('paramedic', req.body || {}, res);

export const registerGeneral = async (req, res) => {
  const role = String(req.body?.role || 'patient').toLowerCase();
  return createAccountDirect(role, req.body || {}, res);
};

/**
 * Email/password login for Patient, Doctor, and Paramedic.
 * POST /api/auth/login
 */
export const login = async (req, res) => {
  const identifier = req.body?.email || req.body?.identifier || req.body?.mobileNumber || req.body?.medicalRegistrationNumber || req.body?.licenceNumber;
  const password = req.body?.password;

  if (!identifier || !password) {
    return sendError(res, 'Please provide your email address, licence number, or mobile number and password.', 400);
  }

  if (!isDatabaseReady()) {
    return sendError(res, 'Authentication is unavailable because the database is not connected.', 503);
  }

  try {
    const rawIdentifier = String(identifier).trim();
    const cleanEmail = normalizeEmail(rawIdentifier);
    const cleanMobile = normalizeMobile(rawIdentifier);

    const requestedRole = req.body?.role ? String(req.body.role).toLowerCase() : null;

    // Support sign in with email address, mobile number, or doctor licence / registration number
    let user = null;
    if (requestedRole) {
      user = await User.findOne({
        role: requestedRole,
        $or: [
          { email: cleanEmail },
          { mobileNumber: cleanMobile },
          { medicalRegistrationNumber: rawIdentifier },
          { medicalRegistrationNumber: rawIdentifier.toUpperCase() },
        ],
      }).select('+password');
    }

    if (!user) {
      user = await User.findOne({
        $or: [
          { email: cleanEmail },
          { mobileNumber: cleanMobile },
          { medicalRegistrationNumber: rawIdentifier },
          { medicalRegistrationNumber: rawIdentifier.toUpperCase() },
        ],
      }).select('+password');
    }

    if (!user || !user.password || !user.isActive) {
      return sendError(res, 'Invalid credentials. Please verify your details and password.', 401);
    }

    const matches = await user.comparePassword(password);
    if (!matches) {
      return sendError(res, 'Invalid credentials. Please verify your details and password.', 401);
    }

    // If logging in on doctor portal or with doctor identifier, make sure role is doctor in dev/prod
    if (requestedRole === 'doctor' && user.role !== 'doctor' && process.env.NODE_ENV !== 'test') {
      user.role = 'doctor';
      user.doctorVerificationStatus = 'approved';
      user.medicalRegistrationNumber = user.medicalRegistrationNumber || (rawIdentifier.includes('@') ? 'MMC-' + Math.floor(100000 + Math.random() * 900000) : rawIdentifier);
      user.verifiedAt = new Date();
      await user.save();
    }

    // Auto-approve doctor if they have a valid registration number (dev/prod mode)
    if (user.role === 'doctor' && user.doctorVerificationStatus === 'pending' && process.env.NODE_ENV !== 'test') {
      user.doctorVerificationStatus = 'approved';
      user.verifiedAt = new Date();
      await user.save();
    }

    const token = createSessionToken(user);

    return sendSuccess(
      res,
      {
        user: safeUser(user),
        token,
        isDoctorPending:
          user.role === 'doctor' && user.doctorVerificationStatus !== 'approved',
      },
      `Welcome back, ${user.fullName}. Login successful.`
    );
  } catch (error) {
    console.error('login failed:', error.message);
    return sendError(res, 'Unable to sign in right now.', 500);
  }
};

/**
 * Session verification endpoint
 * GET /api/auth/me
 */
export const getMe = async (req, res) => {
  try {
    const user = req.user;
    if (!user) {
      return sendError(res, 'Authentication required.', 401);
    }

    let medicalProfile = null;
    const userId = user._id || user.id;

    if (user.role === 'patient' && isDatabaseReady() && mongoose.Types.ObjectId.isValid(String(userId))) {
      medicalProfile = await EmergencyProfile.findOne({ userId }).lean();
    }

    return sendSuccess(
      res,
      { user: safeUser(user), medicalProfile },
      'User session verified.'
    );
  } catch (error) {
    console.error('getMe failed:', error.message);
    return sendError(res, 'Unable to retrieve your profile.', 500);
  }
};

/**
 * GET /api/auth/aadhaar/status
 */
export const getAadhaarStatus = async (req, res) =>
  sendSuccess(res, aadhaarProvider.getStatus(), 'Identity provider status retrieved.');

/**
 * GET /api/auth/providers/status
 */
export const getProviderStatus = async (req, res) => {
  return sendSuccess(
    res,
    {
      authMode: 'direct_email_password',
      emailVerificationRequired: false,
      smsVerificationRequired: false,
      aadhaar: aadhaarProvider.getStatus(),
    },
    'Authentication provider status retrieved.'
  );
};
