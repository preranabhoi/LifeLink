
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';

import { User } from '../models/User.js';
import { EmergencyProfile } from '../models/EmergencyProfile.js';
import { OtpVerification } from '../models/OtpVerification.js';
import { config } from '../config/env.js';
import { sendSuccess, sendError } from '../utils/response.js';

import {
  generateSecureOtp,
  hashOtp,
  verifyOtpHash,
} from '../services/smsProvider.js';

import {
  getEmailProvider,
  getEmailProviderStatus,
  maskEmail,
} from '../services/emailProvider.js';

import {
  getSmsProvider,
  getSmsProviderStatus,
  normalizeMobile,
  maskPhone,
} from '../services/smsProvider.js';

import { aadhaarProvider } from '../services/aadhaarProvider.js';

const isDatabaseReady = () => mongoose.connection.readyState === 1;
const normalizeEmail = (value) =>
  typeof value === 'string' ? value.trim().toLowerCase() : '';

const validRoles = ['patient', 'doctor', 'paramedic'];
const validPurposes = [
  'login',
  'register_patient',
  'register_doctor',
  'register_paramedic',
  'aadhaar_demo',
];

const registrationRole = {
  register_patient: 'patient',
  register_doctor: 'doctor',
  register_paramedic: 'paramedic',
};

const generateLifeLinkId = () =>
  `LK${crypto.randomInt(10000000, 100000000)}`;

const createSessionToken = (user) => {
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

const safeUser = (user) =>
  typeof user.toSafeObject === 'function'
    ? user.toSafeObject()
    : user.toObject
      ? user.toObject({ transform: true })
      : user;

const validatePassword = (password) =>
  typeof password === 'string' && password.length >= 8;

const buildUserData = (role, metadata, email, mobileNumber) => {
  const common = {
    fullName: String(metadata.fullName || '').trim(),
    email,
    mobileNumber,
    // The User model hashes this plain-text password in its pre-save hook.
    password: metadata.password,
    role,
    isActive: true,
    identityVerificationStatus: 'not_started',
    isOfficialAadhaarVerified: false,
    identityVerificationDisclaimer: 'Demo verification only — not verified by UIDAI.',
    isIdentityVerified: false,
  };

  if (role === 'patient') {
    return {
      ...common,
      lifeLinkId: generateLifeLinkId(),
      dateOfBirth: metadata.dateOfBirth || undefined,
      gender: metadata.gender || 'Prefer not to say',
      consentGiven: metadata.consentGiven === true,
      consentTimestamp: metadata.consentGiven === true ? new Date() : null,
    };
  }

  if (role === 'doctor') {
    return {
      ...common,
      medicalRegistrationNumber: String(metadata.medicalRegistrationNumber || '').trim(),
      stateMedicalCouncil: String(metadata.stateMedicalCouncil || 'State Medical Council').trim(),
      specialization: String(metadata.specialization || 'General Medicine').trim(),
      hospitalName: String(metadata.hospitalName || 'Medical Center').trim(),
      doctorVerificationStatus: 'pending',
      verificationAuditTrail: [{
        action: 'submitted',
        status: 'pending',
        changedByName: common.fullName,
        reason: 'Doctor registration submitted after email OTP verification.',
        timestamp: new Date(),
      }],
    };
  }

  return {
    ...common,
    badgeNumber: String(metadata.badgeNumber || '').trim(),
    paramedicOrganization: String(metadata.organization || 'Emergency Response Unit').trim(),
  };
};

/**
 * Email/password login for Patient, Doctor and Paramedic.
 * POST /api/auth/login
 */
export const login = async (req, res) => {
  const email = normalizeEmail(req.body?.email || req.body?.identifier);
  const password = req.body?.password;

  if (!email || !email.includes('@') || !password) {
    return sendError(res, 'Please provide a valid email address and password.', 400);
  }

  if (!isDatabaseReady()) {
    return sendError(res, 'Authentication is unavailable because the database is not connected.', 503);
  }

  try {
    const user = await User.findOne({ email }).select('+password');

    if (!user || !user.password || !user.isActive) {
      return sendError(res, 'Invalid email or password.', 401);
    }

    const matches = await user.comparePassword(password);
    if (!matches) {
      return sendError(res, 'Invalid email or password.', 401);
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
 * Legacy direct registration endpoints are disabled so registration
 * cannot bypass the email OTP verification flow.
 */
const otpRequiredRegistration = (role) => (req, res) =>
  sendError(
    res,
    `Please register as ${role} using email OTP verification.`,
    400
  );

export const registerPatient = otpRequiredRegistration('patient');
export const registerDoctor = otpRequiredRegistration('doctor');
export const registerParamedic = otpRequiredRegistration('paramedic');

export const registerGeneral = async (req, res) => {
  const role = String(req.body?.role || 'patient').toLowerCase();

  if (role === 'admin') {
    return sendError(res, 'Admin accounts cannot be created through public registration.', 403);
  }

  if (!validRoles.includes(role)) {
    return sendError(res, 'Choose patient, doctor, or paramedic registration.', 400);
  }

  return sendSuccess(
    res,
    { role, otpRequired: true },
    'Continue with email OTP verification to create your account.'
  );
};

/**
 * Send OTP.
 * Registration requires an email address and a password in metadata.
 * POST /api/auth/otp/send
 */
export const sendOtp = async (req, res) => {
  const {
    email,
    identifier,
    channel: requestedChannel,
    role = 'patient',
    purpose = 'login',
    metadata = {},
  } = req.body || {};

  if (!validPurposes.includes(purpose)) {
    return sendError(res, 'Invalid OTP purpose.', 400);
  }

  // This application flow uses email OTP. SMS remains available only if
  // explicitly requested for a non-registration legacy purpose.
  const emailInput = normalizeEmail(email || identifier);
  const isEmail = emailInput.includes('@');
  const channel = requestedChannel || (isEmail ? 'email' : 'sms');

  if (purpose.startsWith('register_') && channel !== 'email') {
    return sendError(res, 'Registration verification must use email OTP.', 400);
  }

  const cleanIdentifier =
    channel === 'email'
      ? emailInput
      : normalizeMobile(identifier || req.body?.mobileNumber || '');

  if (channel === 'email' && (!cleanIdentifier || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanIdentifier))) {
    return sendError(res, 'Please provide a valid email address.', 400);
  }

  if (channel === 'sms' && (!cleanIdentifier || cleanIdentifier.length < 10)) {
    return sendError(res, 'Please provide a valid mobile number.', 400);
  }

  const roleForPurpose = registrationRole[purpose];

  if (roleForPurpose && role && role !== roleForPurpose) {
    return sendError(res, `This OTP purpose is for ${roleForPurpose} registration.`, 400);
  }

  const cleanMetadata = { ...metadata };

  if (roleForPurpose) {
    if (!cleanMetadata.fullName || String(cleanMetadata.fullName).trim().length < 2) {
      return sendError(res, 'Please provide your full name.', 400);
    }

    if (!validatePassword(cleanMetadata.password)) {
      return sendError(res, 'Password must be at least 8 characters long.', 400);
    }

    if (roleForPurpose === 'doctor' && !String(cleanMetadata.medicalRegistrationNumber || '').trim()) {
      return sendError(res, 'Medical registration number is required.', 400);
    }

    if (roleForPurpose === 'paramedic' && !String(cleanMetadata.badgeNumber || '').trim()) {
      return sendError(res, 'EMS badge number is required.', 400);
    }

    // Do not store plaintext passwords in OTP metadata.
    cleanMetadata.password = await bcrypt.hash(cleanMetadata.password, 12);
    cleanMetadata.passwordIsHashed = true;
  }

  if (!isDatabaseReady()) {
    return sendError(res, 'OTP verification requires a connected database.', 503);
  }

  try {
    if (purpose === 'login') {
      const existing = channel === 'email'
        ? await User.findOne({ email: cleanIdentifier })
        : await User.findOne({ mobileNumber: cleanIdentifier });

      if (!existing) {
        return sendError(res, 'No account found for this contact. Please register first.', 404);
      }
    }

    if (roleForPurpose) {
      const duplicateConditions = [{ email: cleanIdentifier }];

      if (cleanMetadata.mobileNumber) {
        duplicateConditions.push({
          mobileNumber: normalizeMobile(cleanMetadata.mobileNumber),
        });
      }

      if (cleanMetadata.medicalRegistrationNumber) {
        duplicateConditions.push({
          medicalRegistrationNumber: String(cleanMetadata.medicalRegistrationNumber).trim(),
        });
      }

      if (cleanMetadata.badgeNumber) {
        duplicateConditions.push({ badgeNumber: String(cleanMetadata.badgeNumber).trim() });
      }

      const duplicate = await User.findOne({ $or: duplicateConditions });
      if (duplicate) {
        return sendError(res, 'An account with these details already exists.', 409);
      }
    }

    const now = new Date();
    const activeOtp = await OtpVerification.findOne({
      identifier: cleanIdentifier,
      purpose,
      isVerified: false,
      expiresAt: { $gt: now },
    }).sort({ createdAt: -1 });

    if (activeOtp && activeOtp.resendAfter > now) {
      const waitSeconds = Math.ceil((activeOtp.resendAfter - now) / 1000);
      return sendError(res, `Please wait ${waitSeconds} seconds before requesting another code.`, 429, {
        waitSeconds,
      });
    }

    await OtpVerification.deleteMany({ identifier: cleanIdentifier, purpose });

    const otp = generateSecureOtp();
    const expiresAt = new Date(now.getTime() + 5 * 60 * 1000);
    const resendAfter = new Date(now.getTime() + 60 * 1000);

    // Send first. Only persist the OTP if delivery succeeds.
    if (channel === 'email') {
      await getEmailProvider().sendOtpEmail(cleanIdentifier, otp, purpose);
    } else {
      await getSmsProvider().sendOtp(cleanIdentifier, otp, purpose);
    }

    await OtpVerification.create({
      identifier: cleanIdentifier,
      channel,
      role: roleForPurpose || role,
      purpose,
      otpHash: hashOtp(otp),
      attempts: 0,
      maxAttempts: 5,
      resendAfter,
      expiresAt,
      metadata: cleanMetadata,
      isVerified: false,
    });

    return sendSuccess(
      res,
      {
        identifier: cleanIdentifier,
        channel,
        maskedTarget: channel === 'email' ? maskEmail(cleanIdentifier) : maskPhone(cleanIdentifier),
        purpose,
        expiresInSeconds: 300,
        resendAfterSeconds: 60,
        ...(config.isProduction ? {} : { demoOtp: otp }),
      },
      'Verification code sent. It expires in 5 minutes.'
    );
  } catch (error) {
    console.error('sendOtp failed:', error.message);
    return sendError(res, 'Unable to send the verification code. Check your email provider configuration.', 503);
  }
};

/**
 * Verify OTP and create the account, or complete OTP login.
 * POST /api/auth/otp/verify
 */
export const verifyOtp = async (req, res) => {
  const {
    email,
    identifier,
    otp,
    purpose = 'login',
    metadata = {},
  } = req.body || {};

  const cleanIdentifier = normalizeEmail(email || identifier);

  if (!cleanIdentifier || !cleanIdentifier.includes('@')) {
    return sendError(res, 'Please provide a valid email address.', 400);
  }

  if (!/^\d{6}$/.test(String(otp || '').trim())) {
    return sendError(res, 'Verification code must be exactly 6 digits.', 400);
  }

  if (!validPurposes.includes(purpose)) {
    return sendError(res, 'Invalid OTP purpose.', 400);
  }

  if (!isDatabaseReady()) {
    return sendError(res, 'OTP verification requires a connected database.', 503);
  }

  try {
    const record = await OtpVerification.findOne({
      identifier: cleanIdentifier,
      purpose,
      isVerified: false,
    }).sort({ createdAt: -1 });

    if (!record) {
      return sendError(res, 'No active verification code found. Request a new code.', 404);
    }

    const now = new Date();

    if (!record.expiresAt || record.expiresAt <= now) {
      await OtpVerification.findByIdAndDelete(record._id);
      return sendError(res, 'Verification code expired. Request a new code.', 400);
    }

    if (record.attempts >= record.maxAttempts) {
      await OtpVerification.findByIdAndDelete(record._id);
      return sendError(res, 'Maximum attempts reached. Request a new code.', 429);
    }

    const isValid = verifyOtpHash(String(otp).trim(), record.otpHash);

    if (!isValid) {
      record.attempts += 1;
      if (record.attempts >= record.maxAttempts) {
        await OtpVerification.findByIdAndDelete(record._id);
        return sendError(res, 'Maximum attempts reached. Request a new code.', 429);
      }

      await record.save();
      return sendError(
        res,
        `Incorrect verification code. ${record.maxAttempts - record.attempts} attempts remaining.`,
        400
      );
    }

    // Delete before account creation so this OTP cannot be replayed.
    const merged = { ...(record.metadata || {}), ...(metadata || {}) };
    await OtpVerification.findByIdAndDelete(record._id);

    if (purpose === 'login') {
      const user = await User.findOne({ email: cleanIdentifier });

      if (!user || !user.isActive) {
        return sendError(res, 'Account not found or inactive.', 404);
      }

      return sendSuccess(
        res,
        { user: safeUser(user), token: createSessionToken(user) },
        `Welcome back, ${user.fullName}.`
      );
    }

    const role = registrationRole[purpose];

    if (!role) {
      return sendError(res, 'This OTP purpose does not create an account.', 400);
    }

    // Registration identity is bound to the email address whose OTP was verified.
    if (record.channel !== 'email' || !cleanIdentifier.includes('@')) {
      return sendError(res, 'A verified email address is required for registration.', 400);
    }

    const alreadyExists = await User.findOne({ email: cleanIdentifier });
    if (alreadyExists) {
      return sendError(res, 'An account with this email already exists. Please sign in.', 409);
    }

    if (!merged.password || !merged.passwordIsHashed) {
      return sendError(
        res,
        'Registration details are incomplete. Please restart registration and request a new code.',
        400
      );
    }

    const mobileNumber = normalizeMobile(merged.mobileNumber || '');

    if (!mobileNumber || mobileNumber.length < 10) {
      return sendError(res, 'Please provide a valid mobile number during registration.', 400);
    }

    const userData = buildUserData(role, merged, cleanIdentifier, mobileNumber);

    // The OTP metadata password is already bcrypt-hashed. Tell the model hook
    // explicitly not to hash it a second time.
    const newUser = new User({
      ...userData,
      password: merged.password,
    });
    newUser.$locals.passwordAlreadyHashed = true;
    await newUser.save();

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
        // QR token should be generated only after the patient completes and saves
        // the required medical profile fields.
        qrStatus: 'inactive',
      });
    }

    return sendSuccess(
      res,
      {
        user: safeUser(newUser),
        requiresLogin: true,
        role,
      },
      'Email verified and account created. Please sign in with your email and password.',
      201
    );
  } catch (error) {
    console.error('verifyOtp failed:', error.message);
    if (error?.code === 11000) {
      return sendError(res, 'An account with these details already exists.', 409);
    }
    return sendError(res, 'Unable to complete verification. Please try again.', 500);
  }
};

/**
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
 * This is provider status only, not proof of official Aadhaar verification.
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
      email: getEmailProviderStatus(),
      sms: getSmsProviderStatus(),
      aadhaar: aadhaarProvider.getStatus(),
    },
    'Authentication provider status retrieved.'
  );
};
