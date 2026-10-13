import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';

// Load environment variables from .env file (check root and server folder)
dotenv.config();
const serverEnvPath = path.resolve(process.cwd(), 'server', '.env');
if (fs.existsSync(serverEnvPath)) {
  dotenv.config({ path: serverEnvPath });
}

const parsePort = (val, defaultPort = 5000) => {
  const port = parseInt(val, 10);
  return !isNaN(port) && port > 0 ? port : defaultPort;
};

export const config = {
  port: parsePort(process.env.PORT, 5000),
  nodeEnv: process.env.NODE_ENV || 'development',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  mongoUri: process.env.MONGODB_URI || '',
  jwtSecret: process.env.JWT_SECRET || 'lifelink_default_dev_secret_key_2026',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  bodyLimit: process.env.BODY_LIMIT || '1mb',
  
  // Rate limiting configuration
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) || 15 * 60 * 1000, // 15 minutes
    max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS, 10) || 200, // 200 requests per window
    sensitiveMax: parseInt(process.env.RATE_LIMIT_SENSITIVE_MAX, 10) || 30, // 30 requests per window
  },

  isProduction: process.env.NODE_ENV === 'production',
  isDevelopment: (process.env.NODE_ENV || 'development') === 'development',
  isTest: process.env.NODE_ENV === 'test',
};

// Safe environment overview without exposing secrets
export const getSafeEnvConfig = () => ({
  nodeEnv: config.nodeEnv,
  port: config.port,
  clientUrl: config.clientUrl,
  mongoConfigured: Boolean(config.mongoUri && !config.mongoUri.includes('<username>')),
  bodyLimit: config.bodyLimit,
});

/**
 * Validates critical environment settings in production.
 * Throws fatal error if JWT secret is missing, default, or weak.
 */
export const validateProductionConfig = () => {
  if (config.isProduction) {
    const KNOWN_DEV_SECRETS = [
      'lifelink_default_dev_secret_key_2026',
      'lifelink_dev_jwt_secret_key_change_in_production_2026',
      'your_jwt_secret_key_change_in_production_min_32_chars',
      'dev_jwt_secret_test_key_12345',
      'secret',
      'changeme',
    ];

    if (
      !process.env.JWT_SECRET ||
      KNOWN_DEV_SECRETS.includes(process.env.JWT_SECRET) ||
      process.env.JWT_SECRET.length < 32
    ) {
      throw new Error(
        'SECURITY FATAL: In production, JWT_SECRET must be set to a cryptographically secure key (minimum 32 characters) not matching development default templates.'
      );
    }

    if (
      !config.mongoUri ||
      config.mongoUri.includes('<username>') ||
      config.mongoUri.includes('<password>')
    ) {
      throw new Error(
        'CONFIGURATION FATAL: In production, MONGODB_URI must be configured with a valid database connection string.'
      );
    }
  }
};

