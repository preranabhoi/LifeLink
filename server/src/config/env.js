
import dotenv from 'dotenv';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const currentFile = fileURLToPath(import.meta.url);
const currentDir = path.dirname(currentFile);

// This file is expected at server/src/config/env.js.
const serverDir = path.resolve(currentDir, '..', '..');
const projectRoot = path.resolve(serverDir, '..');

// Load root first, then server/.env.
// Existing process environment variables take precedence.
const envCandidates = [
  path.join(projectRoot, '.env'),
  path.join(serverDir, '.env'),
];

for (const envPath of envCandidates) {
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath, override: false });
  }
}

const parsePositiveInt = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
};

const nodeEnv = process.env.NODE_ENV || 'development';
const isProduction = nodeEnv === 'production';

const mongoUri = (process.env.MONGODB_URI || '').trim();
const jwtSecret = (process.env.JWT_SECRET || '').trim();

const isMongoUriConfigured = (uri) => {
  if (!uri) return false;

  const lower = uri.toLowerCase();

  return (
    !lower.includes('<username>') &&
    !lower.includes('<password>') &&
    !lower.includes('your_username') &&
    !lower.includes('your_password') &&
    (lower.startsWith('mongodb://') ||
      lower.startsWith('mongodb+srv://'))
  );
};

export const config = {
  port: parsePositiveInt(process.env.PORT, 5000),
  nodeEnv,
  clientUrl: (process.env.CLIENT_URL || 'http://localhost:5173')
    .trim()
    .replace(/\/+$/, ''),
  mongoUri,
  jwtSecret: jwtSecret || (isProduction ? '' : 'lifelink_local_development_only_change_me'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  bodyLimit: process.env.BODY_LIMIT || '1mb',

  rateLimit: {
    windowMs: parsePositiveInt(
      process.env.RATE_LIMIT_WINDOW_MS,
      15 * 60 * 1000
    ),
    max: parsePositiveInt(process.env.RATE_LIMIT_MAX_REQUESTS, 200),
    sensitiveMax: parsePositiveInt(
      process.env.RATE_LIMIT_SENSITIVE_MAX,
      30
    ),
  },

  isProduction,
  isDevelopment: nodeEnv === 'development',
  isTest: nodeEnv === 'test',
};

export const getSafeEnvConfig = () => ({
  nodeEnv: config.nodeEnv,
  port: config.port,
  clientUrl: config.clientUrl,
  mongoConfigured: isMongoUriConfigured(config.mongoUri),
  bodyLimit: config.bodyLimit,
});

export const validateProductionConfig = () => {
  if (!config.isProduction) return;

  if (
    !config.jwtSecret ||
    config.jwtSecret.length < 32 ||
    config.jwtSecret === 'lifelink_local_development_only_change_me'
  ) {
    throw new Error(
      'SECURITY FATAL: Set JWT_SECRET to a strong, randomly generated secret of at least 32 characters in production.'
    );
  }

  if (!isMongoUriConfigured(config.mongoUri)) {
    throw new Error(
      'CONFIGURATION FATAL: Set a valid MONGODB_URI before running LifeLink in production.'
    );
  }

  if (!config.clientUrl.startsWith('https://')) {
    throw new Error(
      'CONFIGURATION FATAL: CLIENT_URL must use HTTPS in production.'
    );
  }
};
