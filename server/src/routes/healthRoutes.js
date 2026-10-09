import express from 'express';
import { getHealthStatus } from '../controllers/healthController.js';

const router = express.Router();

/**
 * @route   GET /api/health
 * @desc    Get API and Database health status
 */
router.get('/', getHealthStatus);

export default router;
