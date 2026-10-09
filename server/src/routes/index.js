import express from 'express';
import healthRoutes from './healthRoutes.js';
import authRoutes from './authRoutes.js';
import patientRoutes from './patientRoutes.js';
import doctorRoutes from './doctorRoutes.js';
import adminRoutes from './adminRoutes.js';
import qrRoutes from './qrRoutes.js';

const router = express.Router();

// Mount Health Check endpoint
router.use('/health', healthRoutes);

// Mount Feature Routes
router.use('/auth', authRoutes);
router.use('/patient', patientRoutes);
router.use('/doctor', doctorRoutes);
router.use('/admin', adminRoutes);
router.use('/qr', qrRoutes);

export default router;
