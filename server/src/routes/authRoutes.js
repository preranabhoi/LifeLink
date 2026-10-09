import express from 'express';
import {
  registerGeneral,
  registerPatient,
  registerDoctor,
  registerParamedic,
  login,
  getMe,
} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';
import { sensitiveLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

/**
 * Public Authentication Routes (Rate-limited)
 */
router.post('/register', sensitiveLimiter, registerGeneral);
router.post('/register/patient', sensitiveLimiter, registerPatient);
router.post('/register/doctor', sensitiveLimiter, registerDoctor);
router.post('/register/paramedic', sensitiveLimiter, registerParamedic);
router.post('/login', sensitiveLimiter, login);

/**
 * Protected Session Route
 */
router.get('/me', protect, getMe);

export default router;
