import express from 'express';
import { getPatientMedicalRecords } from '../controllers/doctorController.js';
import { protect, requireApprovedDoctor } from '../middleware/authMiddleware.js';

const router = express.Router();

// Apply protection to all doctor routes
router.use(protect);

/**
 * @route   GET /api/doctor/patient/:id
 * @desc    Get full patient medical record (Requires Approved Doctor status)
 */
router.get('/patient/:id', requireApprovedDoctor, getPatientMedicalRecords);

export default router;
