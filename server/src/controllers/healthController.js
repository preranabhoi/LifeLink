import { getDatabaseStatus } from '../config/db.js';
import { sendSuccess } from '../utils/response.js';

/**
 * @desc    Health check endpoint returning system status
 * @route   GET /api/health
 * @access  Public
 */
export const getHealthStatus = (req, res) => {
  const dbStatus = getDatabaseStatus();

  const healthData = {
    service: 'LifeLink API',
    team: 'LifeSync',
    status: 'online',
    environment: process.env.NODE_ENV || 'development',
    uptime: `${Math.floor(process.uptime())}s`,
    database: dbStatus,
    version: '1.0.0',
    features: {
      patientRegistration: 'ready_for_stage_2',
      doctorVerification: 'ready_for_stage_2',
      qrAccess: 'ready_for_stage_3',
      emergencyAudit: 'ready_for_stage_4',
    },
  };

  return sendSuccess(res, healthData, 'LifeLink backend services are operational');
};
