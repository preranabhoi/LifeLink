import express from 'express';
import {
  getAllDoctors,
  getPendingDoctors,
  verifyDoctorStatus,
  getAdminAuditLogs,
} from '../controllers/adminController.js';
import { protect, requireRole } from '../middleware/authMiddleware.js';

const router = express.Router();

// Enforce admin authentication across all admin routes
router.use(protect);
router.use(requireRole('admin'));

/**
 * @route   GET /api/admin/doctors
 * @desc    List all doctors with optional status filter (?status=pending|approved|rejected)
 */
router.get('/doctors', getAllDoctors);

/**
 * @route   GET /api/admin/doctors/pending
 * @desc    List all doctors pending credential review
 */
router.get('/doctors/pending', getPendingDoctors);

/**
 * @route   PUT /api/admin/doctors/:id/verify
 * @desc    Approve or reject doctor verification status with reason
 */
router.put('/doctors/:id/verify', verifyDoctorStatus);

/**
 * @route   GET /api/admin/audit-logs
 * @desc    Retrieve system-wide audit access history
 */
router.get('/audit-logs', getAdminAuditLogs);

export default router;
