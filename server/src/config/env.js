import dotenv from 'dotenv';

// Load environment variables from .env file
dotenv.config();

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
