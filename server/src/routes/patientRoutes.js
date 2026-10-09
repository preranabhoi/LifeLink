import express from 'express';
import {
  getPatientProfile,
  updatePatientMedicalProfile,
} from '../controllers/patientController.js';
import { protect, requireRole } from '../middleware/authMiddleware.js';

const router = express.Router();

// Apply auth protection to all patient routes
router.use(protect);

/**
 * @route   GET /api/patient/profile
 * @desc    Get logged in patient's profile and medical records
 */
router.get('/profile', requireRole('patient', 'admin'), getPatientProfile);

/**
 * @route   PUT /api/patient/profile
 * @desc    Update logged in patient's medical records (own profile only)
 */
router.put('/profile', requireRole('patient', 'admin'), updatePatientMedicalProfile);

export default router;
