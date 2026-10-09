import express from 'express';
import {
  getPatientProfile,
  updatePatientMedicalProfile,
  addLabReportRecord,
} from '../controllers/patientController.js';
import { protect, requireRole } from '../middleware/authMiddleware.js';

const router = express.Router();

// Enforce authentication on all patient routes
router.use(protect);

/**
 * @route   GET /api/patient/profile
 * @desc    Get logged in patient's profile and medical records
 */
router.get('/profile', requireRole('patient', 'admin'), getPatientProfile);

/**
 * @route   PUT /api/patient/profile
 * @desc    Update logged in patient's medical records
 */
router.put('/profile', requireRole('patient', 'admin'), updatePatientMedicalProfile);

/**
 * @route   POST /api/patient/profile
 * @desc    Create or initialize patient's medical records
 */
router.post('/profile', requireRole('patient', 'admin'), updatePatientMedicalProfile);

/**
 * @route   POST /api/patient/lab-reports
 * @desc    Add a safe lab diagnostic report placeholder record
 */
router.post('/lab-reports', requireRole('patient', 'admin'), addLabReportRecord);

export default router;
