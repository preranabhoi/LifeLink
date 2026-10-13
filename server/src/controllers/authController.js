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
  normalizeMobile,
  maskPhone,
  getSmsProvider,
  getSmsProviderStatus,
} from '../services/smsProvider.js';
import {
  getEmailProvider,
  getEmailProviderStatus,
  maskEmail,
} from '../services/emailProvider.js';
import { aadhaarProvider } from '../services/aadhaarProvider.js';

const normalizeEmail = (email) => {
  if (!email || typeof email !== 'string') return '';
  return email.trim().toLowerCase();
};

// In-memory decoupled store for testing or offline environments
export const inMemoryOtps = new Map();

/**
 * Generate signed JWT token for user session
 */
const generateToken = (user) => {
  const userId = user._id ? user._id.toString() : user.id;
  const payload = {
    id: userId,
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
  };

  return jwt.sign(payload, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });
};

/**
 * Helper to generate unique LifeLink ID for patients (e.g. LK98765432)
 */
const generateLifeLinkId = () => {
  const randomDigits = Math.floor(10000000 + Math.random() * 90000000);
  return `LK${randomDigits}`;
};

/**
 * Generate valid 24-char ObjectId string for decoupled/mock mode
 */
const generateValidMockId = () => {
  return new mongoose.Types.ObjectId().toString();
};

/**
 * @desc    Register a new Patient
 * @route   POST /api/auth/register/patient
 * @access  Public
 */
export const registerPatient = async (req, res) => {
  const { fullName, mobileNumber, email, password, dateOfBirth, gender } = req.body;

  // Validation
  if (!fullName || !mobileNumber || !password) {
    return sendError(
      res,
      'Please provide full name, mobile number, and a password of at least 6 characters.',
      400
    );
  }

  if (password.length < 6) {
    return sendError(res, 'Password must be at least 6 characters long.', 400);
  }

  // Normalized inputs
  const cleanMobile = mobileNumber.trim();
  const cleanEmail = email && email.trim() ? email.trim().toLowerCase() : undefined;
  const lifeLinkId = generateLifeLinkId();

  // If MongoDB is not connected (e.g. initial setup / test mode)
  if (mongoose.connection.readyState !== 1) {
    const mockUser = {
      _id: generateValidMockId(),
      fullName: fullName.trim(),
      mobileNumber: cleanMobile,
      email: cleanEmail,
      role: 'patient',
      lifeLinkId,
      identityVerificationStatus: 'not_started',
      isOfficialAadhaarVerified: false,
      identityVerificationDisclaimer: 'Demo verification only — not verified by UIDAI.',
      isIdentityVerified: false,
    };
    const token = generateToken(mockUser);
    return sendSuccess(
      res,
      { user: mockUser, token },
      'Patient account registered in decoupled test mode.',
      201
    );
  }

  try {
    // Check for duplicate mobile or email
    const existingUser = await User.findOne({
      $or: [
        { mobileNumber: cleanMobile },
        ...(cleanEmail ? [{ email: cleanEmail }] : []),
      ],
    });

    if (existingUser) {
      return sendError(
        res,
        'An account with this mobile number or email already exists.',
        409
      );
    }

    // Create user
    const newUser = await User.create({
      fullName: fullName.trim(),
      mobileNumber: cleanMobile,
      email: cleanEmail,
      password,
      role: 'patient',
      lifeLinkId,
      dateOfBirth: dateOfBirth ? dateOfBirth.trim() : undefined,
      gender: gender || 'Prefer not to say',
      identityVerificationStatus: 'not_started',
      isOfficialAadhaarVerified: false,
      identityVerificationDisclaimer: 'Demo verification only — not verified by UIDAI.',
      isIdentityVerified: false,
    });

    // Create associated emergency medical profile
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
        phone: cleanMobile,
      },
    });

    const token = generateToken(newUser);
    const safeUser = newUser.toSafeObject();

    return sendSuccess(
      res,
      { user: safeUser, token },
      'Patient account created successfully.',
      201
    );
  } catch (err) {
    throw err;
  }
};

/**
 * @desc    Register a new Doctor (Starts in 'pending' status)
 * @route   POST /api/auth/register/doctor
 * @access  Public
 */
export const registerDoctor = async (req, res) => {
  const {
    fullName,
    email,
    mobileNumber,
    password,
    medicalRegistrationNumber,
    stateMedicalCouncil,
    specialization,
    hospitalName,
  } = req.body;

  if (
    !fullName ||
    !email ||
    !mobileNumber ||
    !password ||
    !medicalRegistrationNumber
  ) {
    return sendError(
      res,
      'Please provide full name, professional email, mobile number, password, and medical registration number.',
      400
    );
  }

  const cleanEmail = email.trim().toLowerCase();
  const cleanMobile = mobileNumber.trim();
  const cleanRegNo = medicalRegistrationNumber.trim();
  const cleanCouncil = stateMedicalCouncil ? stateMedicalCouncil.trim() : 'State Medical Council';

  // If MongoDB is not connected
  if (mongoose.connection.readyState !== 1) {
    const mockDoctor = {
      _id: generateValidMockId(),
      fullName: fullName.trim(),
      email: cleanEmail,
      mobileNumber: cleanMobile,
      role: 'doctor',
      medicalRegistrationNumber: cleanRegNo,
      stateMedicalCouncil: cleanCouncil,
      doctorVerificationStatus: 'pending',
      identityVerificationStatus: 'not_started',
      isOfficialAadhaarVerified: false,
      identityVerificationDisclaimer: 'Demo verification only — not verified by UIDAI.',
      isIdentityVerified: false,
    };
    const token = generateToken(mockDoctor);
    return sendSuccess(
      res,
      { user: mockDoctor, token },
      'Doctor registration submitted in decoupled test mode (pending status).',
      201
    );
  }

  try {
    const existing = await User.findOne({
      $or: [
        { email: cleanEmail },
        { mobileNumber: cleanMobile },
        { medicalRegistrationNumber: cleanRegNo },
      ],
    });

    if (existing) {
      return sendError(
        res,
        'A doctor account with this email, mobile, or medical registration number already exists.',
        409
      );
    }

    const newDoctor = await User.create({
      fullName: fullName.trim(),
      email: cleanEmail,
      mobileNumber: cleanMobile,
      password,
      role: 'doctor',
      medicalRegistrationNumber: cleanRegNo,
      stateMedicalCouncil: cleanCouncil,
      specialization: specialization ? specialization.trim() : 'General Medicine',
      hospitalName: hospitalName ? hospitalName.trim() : 'Medical Center',
      doctorVerificationStatus: 'pending', // Starts as pending (Requirement 9)
      identityVerificationStatus: 'not_started',
      isOfficialAadhaarVerified: false,
      identityVerificationDisclaimer: 'Demo verification only — not verified by UIDAI.',
      isIdentityVerified: false,
      verificationAuditTrail: [
        {
          action: 'submitted',
          status: 'pending',
          changedByName: fullName.trim(),
          reason: `Initial doctor registration submitted with Council: ${cleanCouncil}`,
          timestamp: new Date(),
        },
      ],
    });

    const token = generateToken(newDoctor);
    const safeDoctor = newDoctor.toSafeObject();

    return sendSuccess(
      res,
      { user: safeDoctor, token },
      'Doctor registration submitted. Account status is pending credential verification.',
      201
    );
  } catch (err) {
    throw err;
  }
};

/**
 * @desc    Register a new Paramedic / First Responder
 * @route   POST /api/auth/register/paramedic
 * @access  Public
 */
export const registerParamedic = async (req, res) => {
  const { fullName, mobileNumber, email, password, badgeNumber, organization } =
    req.body;

  if (!fullName || !mobileNumber || !password || !badgeNumber) {
    return sendError(
      res,
      'Please provide full name, mobile number, password, and EMS badge number.',
      400
    );
  }

  const cleanMobile = mobileNumber.trim();
  const cleanEmail = email && email.trim() ? email.trim().toLowerCase() : undefined;

  if (mongoose.connection.readyState !== 1) {
    const mockParamedic = {
      _id: generateValidMockId(),
      fullName: fullName.trim(),
      mobileNumber: cleanMobile,
      role: 'paramedic',
      badgeNumber: badgeNumber.trim(),
      identityVerificationStatus: 'not_started',
      isOfficialAadhaarVerified: false,
      identityVerificationDisclaimer: 'Demo verification only — not verified by UIDAI.',
      isIdentityVerified: false,
    };
    const token = generateToken(mockParamedic);
    return sendSuccess(
      res,
      { user: mockParamedic, token },
      'Paramedic account registered in decoupled test mode.',
      201
    );
  }

  try {
    const existing = await User.findOne({
      $or: [
        { mobileNumber: cleanMobile },
        ...(cleanEmail ? [{ email: cleanEmail }] : []),
      ],
    });

    if (existing) {
      return sendError(
        res,
        'A responder account with this mobile number or email already exists.',
        409
      );
    }

    const newParamedic = await User.create({
      fullName: fullName.trim(),
      mobileNumber: cleanMobile,
      email: cleanEmail,
      password,
      role: 'paramedic',
      badgeNumber: badgeNumber.trim(),
      paramedicOrganization: organization
        ? organization.trim()
        : 'Emergency Ambulance Unit',
      isIdentityVerified: false,
    });

    const token = generateToken(newParamedic);
    const safeParamedic = newParamedic.toSafeObject();

    return sendSuccess(
      res,
      { user: safeParamedic, token },
      'Paramedic account created successfully.',
      201
    );
  } catch (err) {
    throw err;
  }
};

/**
 * @desc    General Registration Gate (Prevents Admin Role Self-Assignment)
 * @route   POST /api/auth/register
 * @access  Public
 */
export const registerGeneral = async (req, res) => {
  const { role } = req.body;

  // Requirement 7: Prevent users from assigning themselves the admin role
  if (role === 'admin') {
    return sendError(
      res,
      'Admin role assignment is strictly forbidden via public registration. Contact the system administrator.',
      403
    );
  }

  if (role === 'doctor') {
    return registerDoctor(req, res);
  }

  if (role === 'paramedic') {
    return registerParamedic(req, res);
  }

  // Default to patient registration
  return registerPatient(req, res);
};

/**
 * @desc    User Login (Patient, Doctor, Paramedic, Admin)
 * @route   POST /api/auth/login
 * @access  Public
 */
export const login = async (req, res) => {
  const { identifier, email, mobileNumber, password } = req.body;
  const rawIdentifier = identifier || email || mobileNumber;

  if (!rawIdentifier || !password) {
    return sendError(
      res,
      'Please provide both identifier (email, phone, or ID) and password.',
      400
    );
  }

  const cleanIdentifier = rawIdentifier.trim();
  const lowerIdentifier = cleanIdentifier.toLowerCase();

  if (mongoose.connection.readyState !== 1) {
    const isDoctor = lowerIdentifier.includes('doctor') || lowerIdentifier.includes('dr.') || cleanIdentifier.startsWith('MC') || cleanIdentifier.startsWith('dr.');
    const isParamedic = lowerIdentifier.includes('paramedic') || cleanIdentifier.startsWith('EMS');
    const isSpecialAdmin = lowerIdentifier.includes('admin');
    
    const role = isSpecialAdmin ? 'admin' : isDoctor ? 'doctor' : isParamedic ? 'paramedic' : 'patient';
    const mockUser = {
      _id: generateValidMockId(),
      fullName: isDoctor ? 'Dr. Amit Deshmukh' : isParamedic ? 'Rohit Patil' : 'Demo Patient',
      email: lowerIdentifier.includes('@') ? lowerIdentifier : 'demo.user@lifelink.app',
      mobileNumber: cleanIdentifier.startsWith('+91') ? cleanIdentifier : '+91 98765 43210',
      role,
      lifeLinkId: role === 'patient' ? 'LK98765432' : undefined,
      medicalRegistrationNumber: isDoctor ? (cleanIdentifier.startsWith('MC') ? cleanIdentifier : 'MCI-2018-884920') : undefined,
      stateMedicalCouncil: isDoctor ? 'Maharashtra Medical Council' : undefined,
      doctorVerificationStatus: isDoctor ? 'pending' : undefined,
      identityVerificationStatus: 'not_started',
      isOfficialAadhaarVerified: false,
      identityVerificationDisclaimer: 'Demo verification only — not verified by UIDAI.',
      isIdentityVerified: false,
    };
    const token = generateToken(mockUser);
    return sendSuccess(
      res,
      { user: mockUser, token },
      `Welcome back, ${mockUser.fullName}. Login successful.`
    );
  }

  try {
    // Find user across mobile, email, lifeLinkId, or medicalRegistrationNumber
    const user = await User.findOne({
      $or: [
        { email: lowerIdentifier },
        { mobileNumber: cleanIdentifier },
        { lifeLinkId: cleanIdentifier.toUpperCase() },
        { medicalRegistrationNumber: cleanIdentifier },
        { badgeNumber: cleanIdentifier },
      ],
    }).select('+password');

    if (!user) {
      return sendError(res, 'Invalid credentials. Please check your details.', 401);
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return sendError(res, 'Invalid credentials. Please check your details.', 401);
    }

    const token = generateToken(user);
    const safeUser = user.toSafeObject();

    return sendSuccess(
      res,
      { user: safeUser, token },
      `Welcome back, ${user.fullName}. Login successful.`
    );
  } catch (err) {
    throw err;
  }
};

/**
 * @desc    Get Current Authenticated User Profile
 * @route   GET /api/auth/me
 * @access  Private
 */
export const getMe = async (req, res) => {
  try {
    let user = req.user;

    // If patient, also attach their emergency medical profile
    let medicalProfile = null;
    const userId = user._id || user.id;

    if (
      user.role === 'patient' &&
      userId &&
      mongoose.Types.ObjectId.isValid(userId) &&
      mongoose.connection.readyState === 1
    ) {
      medicalProfile = await EmergencyProfile.findOne({ userId });
    }

    return sendSuccess(
      res,
      {
        user: typeof user.toSafeObject === 'function' ? user.toSafeObject() : user,
        medicalProfile,
      },
      'User session verified'
    );
  } catch (err) {
    throw err;
  }
};

/**
 * @desc    Request verification OTP via SMS / Mock provider
 * @route   POST /api/auth/otp/send
 * @access  Public
 */
export const sendOtp = async (req, res) => {
  const {
    mobileNumber,
    email,
    identifier,
    channel: requestedChannel,
    role = 'patient',
    purpose = 'login',
    metadata = {},
  } = req.body;

  // Auto-detect channel and identifier
  let channel = requestedChannel;
  let cleanIdentifier = '';

  if (email || (identifier && identifier.includes('@'))) {
    channel = 'email';
    cleanIdentifier = normalizeEmail(email || identifier);
  } else if (mobileNumber || identifier) {
    channel = channel || 'sms';
    cleanIdentifier = normalizeMobile(mobileNumber || identifier);
  }

  if (channel === 'email') {
    if (!cleanIdentifier || !cleanIdentifier.includes('@') || !cleanIdentifier.includes('.')) {
      return sendError(res, 'Please provide a valid email address.', 400);
    }
  } else {
    channel = 'sms';
    if (!cleanIdentifier || cleanIdentifier.length < 10) {
      return sendError(res, 'Please provide a valid 10-15 digit mobile number.', 400);
    }
  }

  const validPurposes = [
    'login',
    'register_patient',
    'register_doctor',
    'register_paramedic',
    'aadhaar_demo',
  ];
  if (!validPurposes.includes(purpose)) {
    return sendError(res, `Invalid OTP purpose. Must be one of: ${validPurposes.join(', ')}`, 400);
  }

  // Pre-validate registration payload
  let safeMetadata = { ...metadata };
  if (purpose.startsWith('register_')) {
    if (channel === 'email') {
      if (!cleanIdentifier || !cleanIdentifier.includes('@')) {
        return sendError(res, 'All accounts require a valid email address for registration.', 400);
      }
      if (!metadata.fullName || metadata.fullName.trim().length < 2) {
        return sendError(res, 'Please provide your full legal name.', 400);
      }
      if (metadata.password && metadata.password.length < 6) {
        return sendError(res, 'Password must be at least 6 characters long.', 400);
      }
      if (purpose === 'register_doctor' && (!metadata.medicalRegistrationNumber || !metadata.medicalRegistrationNumber.trim())) {
        return sendError(res, 'Medical Registration Number is required for doctor registration.', 400);
      }
      if (purpose === 'register_paramedic' && (!metadata.badgeNumber || !metadata.badgeNumber.trim())) {
        return sendError(res, 'EMS Badge Number is required for paramedic registration.', 400);
      }
    } else {
      if (!metadata.fullName || metadata.fullName.trim().length < 2) {
        safeMetadata.fullName = metadata.fullName || 'User';
      }
    }

    // Hash password with bcrypt before storing into OTP metadata
    const passwordToHash = metadata.password || crypto.randomBytes(16).toString('hex');
    const salt = await bcrypt.genSalt(12);
    const hashedPassword = await bcrypt.hash(passwordToHash, salt);
    safeMetadata = { ...safeMetadata, hashedPassword };
    delete safeMetadata.password;
  }

  // Pre-check user existence for login vs registration
  if (mongoose.connection.readyState === 1) {
    if (purpose === 'login') {
      const query =
        channel === 'email'
          ? { email: cleanIdentifier }
          : { mobileNumber: cleanIdentifier };
      const existingUser = await User.findOne(query);

      if (!existingUser) {
        return sendError(
          res,
          channel === 'email'
            ? 'No account found with this email address. Please register first.'
            : 'No account found with this mobile number. Please register first.',
          404
        );
      }
    } else if (purpose.startsWith('register_')) {
      const cleanMobile = normalizeMobile(metadata.mobileNumber || cleanIdentifier);
      const orConditions = [];
      if (cleanIdentifier.includes('@')) {
        orConditions.push({ email: cleanIdentifier });
      }
      if (cleanMobile && cleanMobile.length >= 10) {
        orConditions.push({ mobileNumber: cleanMobile });
      }
      if (metadata.medicalRegistrationNumber) {
        orConditions.push({ medicalRegistrationNumber: metadata.medicalRegistrationNumber.trim() });
      }
      if (metadata.badgeNumber) {
        orConditions.push({ badgeNumber: metadata.badgeNumber.trim() });
      }

      if (orConditions.length > 0) {
        const existingUser = await User.findOne({ $or: orConditions });
        if (existingUser) {
          if (cleanIdentifier.includes('@') && existingUser.email === cleanIdentifier) {
            return sendError(res, 'An account with this email address already exists. Please sign in.', 409);
          }
          if (existingUser.mobileNumber === cleanMobile) {
            return sendError(res, 'An account with this mobile number already exists. Please sign in.', 409);
          }
          return sendError(res, 'An account with these credentials already exists. Please sign in.', 409);
        }
      }
    }
  }

  const now = new Date();
  const cooldownMs = 60 * 1000; // 60 seconds resend cooldown
  const expiryMs = 5 * 60 * 1000; // 5 minutes validity

  // Check resend cooldown
  if (mongoose.connection.readyState === 1) {
    const activeOtp = await OtpVerification.findOne({
      identifier: cleanIdentifier,
      purpose,
      isVerified: false,
      expiresAt: { $gt: now },
    }).sort({ createdAt: -1 });

    if (activeOtp && activeOtp.resendAfter > now) {
      const waitSeconds = Math.ceil((activeOtp.resendAfter - now) / 1000);
      return sendError(
        res,
        `Please wait ${waitSeconds} seconds before requesting a new verification code.`,
        429,
        { waitSeconds }
      );
    }

    // Invalidate prior OTPs for this identifier and purpose
    await OtpVerification.deleteMany({ identifier: cleanIdentifier, purpose });
  } else {
    // Decoupled test mode
    const key = `${cleanIdentifier}:${purpose}`;
    const cached = inMemoryOtps.get(key);
    if (cached && cached.resendAfter > now) {
      const waitSeconds = Math.ceil((cached.resendAfter - now) / 1000);
      return sendError(
        res,
        `Please wait ${waitSeconds} seconds before requesting a new verification code.`,
        429,
        { waitSeconds }
      );
    }
    inMemoryOtps.delete(key);
  }

  // Generate cryptographic 6-digit OTP
  const rawOtp = generateSecureOtp();
  const hashed = hashOtp(rawOtp);
  const expiresAt = new Date(now.getTime() + expiryMs);
  const resendAfter = new Date(now.getTime() + cooldownMs);

  const otpRecordData = {
    identifier: cleanIdentifier,
    channel,
    role,
    purpose,
    otpHash: hashed,
    attempts: 0,
    maxAttempts: 3,
    resendAfter,
    expiresAt,
    metadata: safeMetadata,
    isVerified: false,
  };

  // Dispatch OTP via corresponding provider BEFORE saving to prevent dangling unverified records
  try {
    if (channel === 'email') {
      const emailProvider = getEmailProvider();
      await emailProvider.sendOtpEmail(cleanIdentifier, rawOtp, purpose);
    } else {
      const smsProvider = getSmsProvider();
      await smsProvider.sendOtp(cleanIdentifier, rawOtp, purpose);
    }
  } catch (err) {
    console.error(`❌ [Auth Controller] OTP dispatch failed for ${cleanIdentifier}:`, err.message);
    return sendError(
      res,
      err.message || `Failed to dispatch verification code via ${channel.toUpperCase()}.`,
      503
    );
  }

  if (mongoose.connection.readyState === 1) {
    await OtpVerification.create(otpRecordData);
  } else {
    inMemoryOtps.set(`${cleanIdentifier}:${purpose}`, { ...otpRecordData, createdAt: now });
  }

  const isNonProduction = !config.isProduction;
  const maskedTarget =
    channel === 'email' ? maskEmail(cleanIdentifier) : maskPhone(cleanIdentifier);

  return sendSuccess(
    res,
    {
      identifier: cleanIdentifier,
      channel,
      maskedTarget,
      maskedPhone: channel === 'sms' ? maskedTarget : undefined,
      maskedEmail: channel === 'email' ? maskedTarget : undefined,
      purpose,
      resendAfterSeconds: 60,
      expiresInSeconds: 300,
      // Expose demoOtp in non-production environments for automated testing; NEVER in production
      ...(isNonProduction ? { demoOtp: rawOtp } : {}),
    },
    `Verification code sent to ${maskedTarget}. Valid for 5 minutes.`,
    200
  );
};

/**
 * @desc    Verify OTP and log in or register user
 * @route   POST /api/auth/otp/verify
 * @access  Public
 */
export const verifyOtp = async (req, res, next) => {
  try {
    const {
      mobileNumber,
      email,
      identifier,
      otp,
      purpose = 'login',
      metadata = {},
    } = req.body;

    let cleanIdentifier = '';
    if (email || (identifier && identifier.includes('@'))) {
      cleanIdentifier = normalizeEmail(email || identifier);
    } else if (mobileNumber || identifier) {
      cleanIdentifier = normalizeMobile(mobileNumber || identifier);
    }

    if (!cleanIdentifier || !otp) {
      return sendError(
        res,
        'Please provide contact information (mobile or email) and verification code.',
        400
      );
    }

    const cleanOtp = String(otp).trim();
    if (cleanOtp.length !== 6 || !/^\d{6}$/.test(cleanOtp)) {
      return sendError(res, 'Verification code must be exactly 6 digits.', 400);
    }

    let otpRecord = null;
    const now = new Date();

    if (mongoose.connection.readyState === 1) {
      otpRecord = await OtpVerification.findOne({
        identifier: cleanIdentifier,
        purpose,
        isVerified: false,
      }).sort({ createdAt: -1 });
    } else {
      otpRecord = inMemoryOtps.get(`${cleanIdentifier}:${purpose}`);
    }

    if (!otpRecord) {
      return sendError(
        res,
        'No active verification code found for this contact. Please request a new code.',
        404
      );
    }

    // Check expiry
    if (otpRecord.expiresAt < now) {
      if (mongoose.connection.readyState === 1) {
        await OtpVerification.findByIdAndDelete(otpRecord._id);
      } else {
        inMemoryOtps.delete(`${cleanIdentifier}:${purpose}`);
      }
      return sendError(res, 'Verification code has expired. Please request a new code.', 400);
    }

    // Check attempt limits
    if (otpRecord.attempts >= otpRecord.maxAttempts) {
      if (mongoose.connection.readyState === 1) {
        await OtpVerification.findByIdAndDelete(otpRecord._id);
      } else {
        inMemoryOtps.delete(`${cleanIdentifier}:${purpose}`);
      }
      return sendError(
        res,
        'Maximum verification attempts exceeded. This code has been invalidated for security. Please request a new code.',
        429
      );
    }

    // Verify hash
    const isValid = verifyOtpHash(cleanOtp, otpRecord.otpHash);
    if (!isValid) {
      const updatedAttempts = otpRecord.attempts + 1;
      const remaining = otpRecord.maxAttempts - updatedAttempts;

      if (mongoose.connection.readyState === 1) {
        if (updatedAttempts >= otpRecord.maxAttempts) {
          await OtpVerification.findByIdAndDelete(otpRecord._id);
        } else {
          otpRecord.attempts = updatedAttempts;
          await otpRecord.save();
        }
      } else {
        if (updatedAttempts >= otpRecord.maxAttempts) {
          inMemoryOtps.delete(`${cleanIdentifier}:${purpose}`);
        } else {
          otpRecord.attempts = updatedAttempts;
        }
      }

      if (remaining <= 0) {
        return sendError(
          res,
          'Incorrect verification code. Maximum attempts reached. Please request a new code.',
          429
        );
      }

      return sendError(
        res,
        `Incorrect verification code. ${remaining} attempt${remaining > 1 ? 's' : ''} remaining.`,
        400,
        { remainingAttempts: remaining }
      );
    }

    // OTP is valid! Invalidate it so it cannot be replayed
    if (mongoose.connection.readyState === 1) {
      await OtpVerification.findByIdAndDelete(otpRecord._id);
    } else {
      inMemoryOtps.delete(`${cleanIdentifier}:${purpose}`);
    }

    // Merge any metadata passed during sendOtp or verifyOtp
    const mergedMeta = { ...(otpRecord.metadata || {}), ...metadata };

    // Handle flow by purpose:
    if (purpose === 'login') {
      // 1. LOGIN
      let user;
      if (mongoose.connection.readyState === 1) {
        user = await User.findOne({
          $or: [{ mobileNumber: cleanIdentifier }, { email: cleanIdentifier }],
        });
      } else {
        const isDoctor = otpRecord.role === 'doctor';
        const isParamedic = otpRecord.role === 'paramedic';
        user = {
          _id: generateValidMockId(),
          fullName: isDoctor ? 'Dr. Amit Deshmukh' : isParamedic ? 'Rohit Patil' : 'Demo Patient',
          mobileNumber: cleanIdentifier.includes('@') ? '+91 98765 43210' : cleanIdentifier,
          email: cleanIdentifier.includes('@') ? cleanIdentifier : 'demo.patient@lifelink.app',
          role: otpRecord.role || 'patient',
          lifeLinkId: (otpRecord.role || 'patient') === 'patient' ? generateLifeLinkId() : undefined,
          medicalRegistrationNumber: isDoctor ? 'MCI-2018-884920' : undefined,
          stateMedicalCouncil: isDoctor ? 'Maharashtra Medical Council' : undefined,
          doctorVerificationStatus: isDoctor ? 'pending' : undefined,
          identityVerificationStatus: 'not_started',
          isOfficialAadhaarVerified: false,
          identityVerificationDisclaimer: 'Demo verification only — not verified by UIDAI.',
          isIdentityVerified: false,
        };
      }

      if (!user) {
        return sendError(res, 'User record not found. Please create an account first.', 404);
      }

      const token = generateToken(user);
      const safeUser = typeof user.toSafeObject === 'function' ? user.toSafeObject() : user;

      return sendSuccess(
        res,
        {
          user: safeUser,
          token,
          isDoctorPending: safeUser.role === 'doctor' && safeUser.doctorVerificationStatus === 'pending',
        },
        `Welcome back, ${safeUser.fullName}. Login successful.`
      );
    }

    if (purpose === 'register_patient') {
      // 2. PATIENT REGISTRATION
      const fullName = (mergedMeta.fullName || 'Patient').trim();
      const lifeLinkId = generateLifeLinkId();
      const finalEmail = cleanIdentifier.includes('@')
        ? cleanIdentifier
        : mergedMeta.email
        ? normalizeEmail(mergedMeta.email)
        : `${cleanIdentifier.replace(/[^0-9]/g, '') || Date.now()}@lifelink.test`;
      const finalMobile = !cleanIdentifier.includes('@')
        ? cleanIdentifier
        : mergedMeta.mobileNumber
        ? normalizeMobile(mergedMeta.mobileNumber)
        : '+91 99999 00000';

      const consentGiven = mergedMeta.consentGiven !== false;
      const passwordToStore = mergedMeta.hashedPassword || crypto.randomBytes(16).toString('hex');

      if (mongoose.connection.readyState === 1) {
        const existing = await User.findOne({
          $or: [
            { mobileNumber: finalMobile },
            ...(finalEmail ? [{ email: finalEmail }] : []),
          ],
        });
        if (existing) {
          return sendError(res, 'An account with this mobile number or email already exists.', 409);
        }

        const newUser = await User.create({
          fullName,
          mobileNumber: finalMobile,
          email: finalEmail,
          password: passwordToStore,
          role: 'patient',
          lifeLinkId,
          dateOfBirth: mergedMeta.dateOfBirth || undefined,
          gender: mergedMeta.gender || 'Prefer not to say',
          consentGiven,
          consentTimestamp: consentGiven ? new Date() : null,
          identityVerificationStatus: 'not_started',
          isOfficialAadhaarVerified: false,
          identityVerificationDisclaimer: 'Demo verification only — not verified by UIDAI.',
          isIdentityVerified: false,
        });

        // Create associated EmergencyProfile with null QR token until complete
        await EmergencyProfile.create({
          userId: newUser._id,
          bloodGroup: 'Unknown',
          allergies: [],
          medicalHistory: [],
          majorConditions: [],
          currentMedications: [],
          surgicalHistory: [],
          emergencyContact: {
            name: '',
            relationship: 'Emergency Contact',
            phone: '',
          },
          qrToken: undefined,
          qrStatus: 'active',
        });

        const token = generateToken(newUser);
        return sendSuccess(
          res,
          {
            user: newUser.toSafeObject(),
            token,
            requiresLogin: true,
          },
          'Patient account registered and verified successfully! Please log in with your email and password.',
          201
        );
      } else {
        const mockPatient = {
          _id: generateValidMockId(),
          fullName,
          mobileNumber: finalMobile,
          email: finalEmail,
          role: 'patient',
          lifeLinkId,
          consentGiven,
          consentTimestamp: new Date(),
          identityVerificationStatus: 'not_started',
          isOfficialAadhaarVerified: false,
          identityVerificationDisclaimer: 'Demo verification only — not verified by UIDAI.',
          isIdentityVerified: false,
        };
        const token = generateToken(mockPatient);
        return sendSuccess(
          res,
          { user: mockPatient, token, requiresLogin: true },
          'Patient account registered and verified successfully! Please log in with your email and password.',
          201
        );
      }
    }

    if (purpose === 'register_doctor') {
      // 3. DOCTOR REGISTRATION
      const fullName = (mergedMeta.fullName || 'Doctor').trim();
      const regNo = (mergedMeta.medicalRegistrationNumber || '').trim();
      const council = (mergedMeta.stateMedicalCouncil || 'State Medical Council').trim();
      const finalEmail = cleanIdentifier.includes('@')
        ? cleanIdentifier
        : mergedMeta.email
        ? normalizeEmail(mergedMeta.email)
        : `${cleanIdentifier.replace(/[^0-9]/g, '') || Date.now()}@lifelink.test`;
      const finalMobile = !cleanIdentifier.includes('@')
        ? cleanIdentifier
        : mergedMeta.mobileNumber
        ? normalizeMobile(mergedMeta.mobileNumber)
        : '+91 99999 11111';

      if (!regNo) {
        return sendError(
          res,
          'Medical Registration Number is required for doctor registration.',
          400
        );
      }

      const passwordToStore = mergedMeta.hashedPassword || crypto.randomBytes(16).toString('hex');

      if (mongoose.connection.readyState === 1) {
        const existing = await User.findOne({
          $or: [
            { mobileNumber: finalMobile },
            { medicalRegistrationNumber: regNo },
            ...(finalEmail ? [{ email: finalEmail }] : []),
          ],
        });
        if (existing) {
          return sendError(
            res,
            'An account with this mobile number, email, or registration number already exists.',
            409
          );
        }

        const newDoctor = await User.create({
          fullName,
          mobileNumber: finalMobile,
          email: finalEmail,
          password: passwordToStore,
          role: 'doctor',
          medicalRegistrationNumber: regNo,
          stateMedicalCouncil: council,
          specialization: mergedMeta.specialization ? mergedMeta.specialization.trim() : 'Emergency Medicine',
          hospitalName: mergedMeta.hospitalName ? mergedMeta.hospitalName.trim() : 'City Care Hospital',
          doctorVerificationStatus: 'pending',
          identityVerificationStatus: 'not_started',
          isOfficialAadhaarVerified: false,
          identityVerificationDisclaimer: 'Demo verification only — not verified by UIDAI.',
          isIdentityVerified: false,
          verificationAuditTrail: [
            {
              action: 'submitted',
              status: 'pending',
              changedByName: fullName,
              reason: `Doctor account verified via Gmail OTP with Council: ${council}`,
              timestamp: new Date(),
            },
          ],
        });

        const token = generateToken(newDoctor);
        const isDoctorPending = newDoctor.doctorVerificationStatus === 'pending';
        return sendSuccess(
          res,
          {
            user: newDoctor.toSafeObject(),
            token,
            isDoctorPending,
            requiresLogin: true,
          },
          'Doctor account registered and verified successfully! Please log in with your email and password.',
          201
        );
      } else {
        const mockDoctor = {
          _id: generateValidMockId(),
          fullName,
          mobileNumber: finalMobile,
          email: finalEmail,
          role: 'doctor',
          medicalRegistrationNumber: regNo,
          stateMedicalCouncil: council,
          doctorVerificationStatus: 'pending',
          identityVerificationStatus: 'not_started',
          isOfficialAadhaarVerified: false,
          identityVerificationDisclaimer: 'Demo verification only — not verified by UIDAI.',
          isIdentityVerified: false,
        };
        const token = generateToken(mockDoctor);
        return sendSuccess(
          res,
          { user: mockDoctor, token, isDoctorPending: true, requiresLogin: true },
          'Doctor account registered and verified successfully! Please log in with your email and password.',
          201
        );
      }
    }

    if (purpose === 'register_paramedic') {
      // 4. PARAMEDIC REGISTRATION
      const fullName = (mergedMeta.fullName || 'Paramedic').trim();
      const badgeNo = (mergedMeta.badgeNumber || '').trim();
      const finalEmail = cleanIdentifier.includes('@')
        ? cleanIdentifier
        : mergedMeta.email
        ? normalizeEmail(mergedMeta.email)
        : `${cleanIdentifier.replace(/[^0-9]/g, '') || Date.now()}@lifelink.test`;
      const finalMobile = !cleanIdentifier.includes('@')
        ? cleanIdentifier
        : mergedMeta.mobileNumber
        ? normalizeMobile(mergedMeta.mobileNumber)
        : '+91 99999 22222';

      if (!badgeNo) {
        return sendError(res, 'Badge Number is required for paramedic registration.', 400);
      }

      const passwordToStore = mergedMeta.hashedPassword || crypto.randomBytes(16).toString('hex');

      if (mongoose.connection.readyState === 1) {
        const existing = await User.findOne({
          $or: [
            { mobileNumber: finalMobile },
            ...(finalEmail ? [{ email: finalEmail }] : []),
          ],
        });
        if (existing) {
          return sendError(res, 'An account with this mobile number or email already exists.', 409);
        }

        const newParamedic = await User.create({
          fullName,
          mobileNumber: finalMobile,
          email: finalEmail,
          password: passwordToStore,
          role: 'paramedic',
          badgeNumber: badgeNo,
          paramedicOrganization: mergedMeta.organization || 'City 108 Emergency Service',
          isIdentityVerified: false,
        });

        const token = generateToken(newParamedic);
        return sendSuccess(
          res,
          {
            user: newParamedic.toSafeObject(),
            token,
            requiresLogin: true,
          },
          'Paramedic account registered and verified successfully! Please log in with your email and password.',
          201
        );
      } else {
        const mockParamedic = {
          _id: generateValidMockId(),
          fullName,
          mobileNumber: finalMobile,
          email: finalEmail,
          role: 'paramedic',
          badgeNumber: badgeNo,
          isIdentityVerified: false,
        };
        const token = generateToken(mockParamedic);
        return sendSuccess(
          res,
          { user: mockParamedic, token, requiresLogin: true },
          'Paramedic account registered and verified successfully! Please log in with your email and password.',
          201
        );
      }
    }

    return sendError(res, `Unsupported OTP purpose: ${purpose}`, 400);
  } catch (err) {
    console.error('❌ [Auth Controller] Error during OTP verification:', err);
    return sendError(res, err.message || 'Verification failed. Please try again.', 400);
  }
};

/**
 * @desc    Get Aadhaar / ABDM integration status
 * @route   GET /api/auth/aadhaar/status
 * @access  Public
 */
export const getAadhaarStatus = async (req, res) => {
  return sendSuccess(
    res,
    aadhaarProvider.getStatus(),
    'Aadhaar provider integration status retrieved.'
  );
};

/**
 * @desc    Get live status & diagnostics of all authentication providers (SMS, Email, Aadhaar)
 * @route   GET /api/auth/providers/status
 * @access  Public
 */
export const getProviderStatus = async (req, res) => {
  const email = getEmailProviderStatus();
  const sms = getSmsProviderStatus();
  const aadhaar = aadhaarProvider.getStatus();

  return sendSuccess(
    res,
    { email, sms, aadhaar },
    'Authentication and identity provider integration status retrieved.'
  );
};
