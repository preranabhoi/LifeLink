
import { getDatabaseStatus, pingDatabase } from '../config/db.js';
import { sendSuccess, sendError } from '../utils/response.js';

const formatUptime = (seconds) => {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);

  const parts = [];
  if (days) parts.push(`${days}d`);
  if (hours) parts.push(`${hours}h`);
  if (minutes) parts.push(`${minutes}m`);
  parts.push(`${secs}s`);

  return parts.join(' ');
};

const roundMb = (bytes) =>
  Math.round((bytes / (1024 * 1024)) * 100) / 100;

/**
 * GET /api/health
 * Public service health endpoint.
 */
export const getHealthStatus = (req, res) => {
  try {
    const dbStatus = getDatabaseStatus();
    const uptimeSeconds = Math.floor(process.uptime());
    const memory = process.memoryUsage();

    const isHealthy = Boolean(dbStatus.isConnected);

    const data = {
      service: 'LifeLink API',
      team: 'LifeSync',
      status: isHealthy ? 'online' : 'degraded',
      environment: process.env.NODE_ENV || 'development',
      uptime: {
        seconds: uptimeSeconds,
        formatted: formatUptime(uptimeSeconds),
      },
      system: {
        nodeVersion: process.version,
        platform: process.platform,
        memory: {
          rssMb: roundMb(memory.rss),
          heapUsedMb: roundMb(memory.heapUsed),
        },
      },
      database: {
        status: dbStatus.status,
        isConnected: Boolean(dbStatus.isConnected),
        isConfigured: Boolean(dbStatus.isConfigured),
      },
      version: '1.0.0',
    };

    return sendSuccess(
      res,
      data,
      isHealthy
        ? 'LifeLink API is online.'
        : 'LifeLink API is responding, but the database is unavailable.'
    );
  } catch (error) {
    console.error('getHealthStatus failed:', error.message);
    return sendError(res, 'Unable to retrieve service health.', 500);
  }
};

/**
 * GET /api/health/db
 * Database connectivity and ping diagnostics.
 */
export const getDatabaseHealth = async (req, res) => {
  try {
    const dbStatus = getDatabaseStatus();
    const pingResult = await pingDatabase();

    const connected = Boolean(dbStatus.isConnected);
    const pingSucceeded = Boolean(pingResult?.success);

    const data = {
      database: 'MongoDB',
      status: connected && pingSucceeded ? 'healthy' : 'unavailable',
      isConnected: connected,
      isConfigured: Boolean(dbStatus.isConfigured),
      ping: {
        active: pingSucceeded,
        latencyMs: Number.isFinite(pingResult?.latencyMs)
          ? pingResult.latencyMs
          : null,
        message: pingResult?.message || 'No ping result available.',
      },
      recommendation: connected && pingSucceeded
        ? 'The database connection is active and responding.'
        : dbStatus.isConfigured
          ? 'The database is configured but is not responding normally.'
          : 'Configure MONGODB_URI in the server environment to enable persistent storage.',
    };

    return sendSuccess(
      res,
      data,
      connected && pingSucceeded
        ? 'Database connection is healthy.'
        : 'Database connectivity needs attention.'
    );
  } catch (error) {
    console.error('getDatabaseHealth failed:', error.message);
    return sendError(res, 'Unable to check database health.', 500);
  }
};
