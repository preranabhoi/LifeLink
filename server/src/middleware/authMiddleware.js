import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { config } from '../config/env.js';
import { User } from '../models/User.js';
import { sendError } from '../utils/response.js';

/**
 * Authentication Middleware: Validates Bearer JWT tokens
 */
export const protect = async (req, res, next) => {
  let token;

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  }

  if (!token) {
    return sendError(
      res,
      'Access denied. Authentication token is missing.',
      401
    );
  }

  try {
    const decoded = jwt.verify(token, config.jwtSecret);

    let user = null;
    // Only attempt DB query if MongoDB is connected and ID is a valid ObjectId
    if (mongoose.connection.readyState === 1 && mongoose.Types.ObjectId.isValid(decoded.id)) {
      try {
        user = await User.findById(decoded.id).select('-password');
      } catch (dbErr) {
        user = null;
      }
    }

    if (!user) {
      // Construct safe authenticated user from decoded token payload
      user = {
        _id: decoded.id,
        id: decoded.id,
        fullName: decoded.fullName || 'LifeLink User',
        role: decoded.role || 'patient',
        doctorVerificationStatus: decoded.doctorVerificationStatus || 'pending',
        identityVerificationStatus: decoded.identityVerificationStatus || 'not_started',
        isOfficialAadhaarVerified: false,
        identityVerificationDisclaimer: 'Demo verification only — not verified by UIDAI.',
        isIdentityVerified: Boolean(decoded.isIdentityVerified),
        lifeLinkId: decoded.lifeLinkId || null,
        mobileNumber: decoded.mobileNumber || null,
        email: decoded.email || null,
      };
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return sendError(
        res,
        'Your session has expired. Please log in again.',
        401
      );
    }
    return sendError(
      res,
      'Invalid authentication token. Please log in again.',
      401
    );
  }
};

/**
 * Role-Based Authorization Middleware (Requirement 5)
 * @param  {...string} allowedRoles Roles permitted to access the route
 */
export const requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return sendError(res, 'Authentication required.', 401);
    }

    if (!allowedRoles.includes(req.user.role)) {
      return sendError(
        res,
        `Access forbidden: requires one of the following roles: [${allowedRoles.join(', ')}].`,
        403
      );
    }

    next();
  };
};

/**
 * Doctor Verification Authorization Middleware (Requirement 9)
 * Enforces that doctors must have an approved verification status to access patient records.
 */
export const requireApprovedDoctor = (req, res, next) => {
  if (!req.user) {
    return sendError(res, 'Authentication required.', 401);
  }

  if (req.user.role !== 'doctor' && req.user.role !== 'admin') {
    return sendError(res, 'Access forbidden: doctor access required.', 403);
  }

  if (req.user.role === 'doctor' && req.user.doctorVerificationStatus !== 'approved') {
    return sendError(
      res,
      'Doctor credentials are currently pending administrative verification. Access to patient medical records is restricted until approval.',
      403,
      { status: req.user.doctorVerificationStatus }
    );
  }

  next();
};

/**
 * Self-or-Admin Authorization Middleware (Requirement 10)
 * Ensures patients can only access or modify their own resource unless user is admin.
 */
export const requireSelfOrAdmin = (getOwnerIdFromReq) => {
  return (req, res, next) => {
    if (!req.user) {
      return sendError(res, 'Authentication required.', 401);
    }

    if (req.user.role === 'admin') {
      return next();
    }

    const ownerId = getOwnerIdFromReq ? getOwnerIdFromReq(req) : req.params.id;
    const currentUserId = req.user._id ? req.user._id.toString() : req.user.id?.toString();

    if (ownerId && currentUserId && ownerId.toString() !== currentUserId) {
      return sendError(
        res,
        'Access forbidden: you are only authorized to access or modify your own profile.',
        403
      );
    }

    next();
  };
};
