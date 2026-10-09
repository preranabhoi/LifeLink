import express from 'express';
import { getHealthStatus, getDatabaseHealth } from '../controllers/healthController.js';

const router = express.Router();

/**
 * @route   GET /api/health
 * @desc    General API System Health Status
 */
router.get('/', getHealthStatus);

/**
 * @route   GET /api/health/db
 * @desc    Detailed Database Connection Status & Ping
 */
router.get('/db', getDatabaseHealth);

export default router;
