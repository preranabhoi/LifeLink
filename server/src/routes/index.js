import express from 'express';
import healthRoutes from './healthRoutes.js';

const router = express.Router();

// Mount Health Check endpoint
router.use('/health', healthRoutes);

// Placeholder for upcoming feature routes
// router.use('/auth', authRoutes);
// router.use('/patient', patientRoutes);
// router.use('/doctor', doctorRoutes);
// router.use('/emergency', emergencyRoutes);

export default router;
