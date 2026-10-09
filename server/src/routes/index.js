import express from 'express';
import healthRoutes from './healthRoutes.js';
import authRoutes from './authRoutes.js';
import patientRoutes from './patientRoutes.js';
import doctorRoutes from './doctorRoutes.js';
import adminRoutes from './adminRoutes.js';

const router = express.Router();

// Mount Health Check endpoint
router.use('/health', healthRoutes);

// Mount Authentication & Role-Based Routes
router.use('/auth', authRoutes);
router.use('/patient', patientRoutes);
router.use('/doctor', doctorRoutes);
router.use('/admin', adminRoutes);

export default router;
