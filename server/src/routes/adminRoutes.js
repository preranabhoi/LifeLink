import express from 'express';
import {
  getPendingDoctors,
  verifyDoctorStatus,
} from '../controllers/adminController.js';
import { protect, requireRole } from '../middleware/authMiddleware.js';

const router = express.Router();

// Enforce admin authentication across all admin routes
router.use(protect);
router.use(requireRole('admin'));

/**
 * @route   GET /api/admin/doctors/pending
 * @desc    List all doctors pending credential review
 */
router.get('/doctors/pending', getPendingDoctors);

/**
 * @route   PUT /api/admin/doctors/:id/verify
 * @desc    Approve or reject doctor verification status
 */
router.put('/doctors/:id/verify', verifyDoctorStatus);

export default router;
