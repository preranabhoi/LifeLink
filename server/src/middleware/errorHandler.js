import { sendError } from '../utils/response.js';
import { config } from '../config/env.js';

/**
 * Centralized global error handling middleware
 */
export const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || (res.statusCode === 200 ? 500 : res.statusCode);
  let message = err.message || 'Internal Server Error';
  let errors = undefined;

  // 1. Handle JSON syntax parse error (malformed request body)
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    statusCode = 400;
    message = 'Malformed JSON payload in request body';
  }

  // 2. Handle Mongoose CastError (invalid ObjectId or type)
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid format for field: ${err.path}`;
  }

  // 3. Handle Mongoose ValidationError
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Data validation failed';
    errors = Object.values(err.errors || {}).map((e) => ({
      field: e.path,
      message: e.message,
    }));
  }

  // 4. Handle Mongoose Duplicate Key Error (code 11000)
  if (err.code === 11000) {
    statusCode = 409;
    const duplicatedField = Object.keys(err.keyValue || {})[0] || 'field';
    message = `Duplicate entry: a record with this ${duplicatedField} already exists.`;
  }

  // 5. Handle JWT Authentication Errors
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid authentication token';
  } else if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Authentication token has expired';
  }

  // Safe logging in development without leaking confidential credentials
  if (!config.isTest) {
    console.error(`❌ [LifeLink API Error] ${req.method} ${req.originalUrl} [${statusCode}]: ${message}`);
  }

  return sendError(
    res,
    message,
    statusCode,
    errors || (config.isDevelopment && err.stack ? { stack: err.stack } : undefined)
  );
};
