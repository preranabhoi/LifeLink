import { getDatabaseStatus, pingDatabase } from '../config/db.js';
import { sendSuccess } from '../utils/response.js';

/**
 * Format uptime seconds into human-readable duration
 */
const formatUptime = (seconds) => {
  const d = Math.floor(seconds / (3600 * 24));
  const h = Math.floor((seconds % (3600 * 24)) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  const parts = [];
  if (d > 0) parts.push(`${d}d`);
  if (h > 0) parts.push(`${h}h`);
  if (m > 0) parts.push(`${m}m`);
  parts.push(`${s}s`);
  return parts.join(' ');
};

/**
 * @desc    General System Health Check
 * @route   GET /api/health
 * @access  Public
 */
export const getHealthStatus = (req, res) => {
  const dbStatus = getDatabaseStatus();
  const uptimeSeconds = Math.floor(process.uptime());
  const memUsage = process.memoryUsage();

  const healthData = {
    service: 'LifeLink API',
    team: 'LifeSync',
    status: 'online',
    environment: process.env.NODE_ENV || 'development',
    uptime: {
      seconds: uptimeSeconds,
      formatted: formatUptime(uptimeSeconds),
    },
    system: {
      nodeVersion: process.version,
      platform: process.platform,
      memory: {
        rssMb: Math.round((memUsage.rss / 1024 / 1024) * 100) / 100,
        heapUsedMb: Math.round((memUsage.heapUsed / 1024 / 1024) * 100) / 100,
      },
    },
    database: {
      status: dbStatus.status,
      isConnected: dbStatus.isConnected,
      isConfigured: dbStatus.isConfigured,
      host: dbStatus.host,
    },
    version: '1.0.0',
    roadmap: {
      stage1Foundation: 'completed',
      stage2BackendMongo: 'active',
      stage3AuthAndQR: 'ready_for_stage_3',
      stage4EmergencyAudit: 'ready_for_stage_4',
    },
  };

  return sendSuccess(res, healthData, 'LifeLink backend services are operational');
};

/**
 * @desc    Detailed Sanitized Database Status & Ping Probe
 * @route   GET /api/health/db
 * @access  Public
 */
export const getDatabaseHealth = async (req, res) => {
  const dbStatus = getDatabaseStatus();
  const pingResult = await pingDatabase();

  const data = {
    database: 'MongoDB Atlas',
    status: dbStatus.status,
    isConnected: dbStatus.isConnected,
    isConfigured: dbStatus.isConfigured,
    cluster: dbStatus.host,
    name: dbStatus.name,
    ping: {
      active: pingResult.success,
      latencyMs: pingResult.latencyMs,
      message: pingResult.message,
    },
    recommendation: dbStatus.isConnected
      ? 'MongoDB Atlas is active and responding to queries.'
      : dbStatus.isConfigured
      ? 'MongoDB Atlas is configured but currently disconnected or connecting.'
      : 'Set a valid MONGODB_URI in server/.env to enable live persistence.',
  };

  return sendSuccess(
    res,
    data,
    dbStatus.isConnected
      ? 'Database connection is healthy and responsive'
      : 'Database is currently offline (decoupled mode)'
  );
};
