import express from 'express';
import {
  getMyQR,
  regenerateQR,
  revokeQR,
  resolveQR,
} from '../controllers/qrController.js';
import { protect, requireRole } from '../middleware/authMiddleware.js';
import { sensitiveLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

// Enforce authentication on all QR routes
router.use(protect);

/**
 * Patient QR Management
 */
router.get('/my-qr', requireRole('patient', 'admin'), getMyQR);
router.post('/generate', requireRole('patient', 'admin'), regenerateQR);
router.post('/regenerate', requireRole('patient', 'admin'), regenerateQR);
router.post('/revoke', requireRole('patient', 'admin'), revokeQR);

/**
 * Authorized Responder Scan Resolution
 */
router.post(
  '/resolve',
  sensitiveLimiter,
  requireRole('doctor', 'paramedic', 'admin'),
  resolveQR
);

export default router;
