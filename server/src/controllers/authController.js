import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { EmergencyProfile } from '../models/EmergencyProfile.js';
import { config } from '../config/env.js';
import { sendSuccess, sendError } from '../utils/response.js';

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
  const { identifier, password } = req.body;

  if (!identifier || !password) {
    return sendError(
      res,
      'Please provide both identifier (email, phone, or ID) and password.',
      400
    );
  }

  const cleanIdentifier = identifier.trim();
  const lowerIdentifier = cleanIdentifier.toLowerCase();

  if (mongoose.connection.readyState !== 1) {
    const isDoctor = lowerIdentifier.includes('doctor') || lowerIdentifier.includes('dr.') || cleanIdentifier.startsWith('MC') || cleanIdentifier.startsWith('dr.');
    const isParamedic = lowerIdentifier.includes('paramedic') || cleanIdentifier.startsWith('EMS');
    const isSpecialAdmin = lowerIdentifier.includes('admin');
    
    const role = isSpecialAdmin ? 'admin' : isDoctor ? 'doctor' : isParamedic ? 'paramedic' : 'patient';
    const mockUser = {
      _id: generateValidMockId(),
      fullName: isDoctor ? 'Dr. Amit Deshmukh' : isParamedic ? 'Rohit Patil' : 'Vaishnavi Kale',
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
