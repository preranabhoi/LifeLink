import rateLimit from 'express-rate-limit';
import { config } from '../config/env.js';
import { sendError } from '../utils/response.js';

/**
 * Standard API Rate Limiter
 */
export const apiLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.max,
  standardHeaders: true, // Return rate limit info in `RateLimit-*` headers
  legacyHeaders: false, // Disable `X-RateLimit-*` headers
  handler: (req, res) => {
    return sendError(
      res,
      'Too many requests from this IP address. Please try again later.',
      429
    );
  },
  skip: () => config.isTest, // Disable rate limiting in test environments
});

/**
 * Strict Rate Limiter for Sensitive Routes (Auth, Identity, Emergency Scans)
 */
export const sensitiveLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.sensitiveMax,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    return sendError(
      res,
      'Too many sensitive requests from this IP address. Rate limit exceeded for security.',
      429
    );
  },
  skip: () => config.isTest,
});
