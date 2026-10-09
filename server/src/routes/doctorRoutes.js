import express from 'express';
import {
  submitDoctorCredentials,
  getDoctorVerificationStatus,
  getPatientMedicalRecords,
} from '../controllers/doctorController.js';
import { protect, requireRole, requireApprovedDoctor } from '../middleware/authMiddleware.js';

const router = express.Router();

// Apply protection to all doctor routes
router.use(protect);

/**
 * @route   PUT /api/doctor/credentials
 * @desc    Submit or update doctor credentials (Reg No + State Medical Council)
 */
router.put('/credentials', requireRole('doctor'), submitDoctorCredentials);

/**
 * @route   GET /api/doctor/status
 * @desc    Get current doctor's verification status
 */
router.get('/status', requireRole('doctor'), getDoctorVerificationStatus);

/**
 * @route   GET /api/doctor/patient/:id
 * @desc    Get full patient medical record (Requires Approved Doctor status)
 */
router.get('/patient/:id', requireApprovedDoctor, getPatientMedicalRecords);

export default router;
