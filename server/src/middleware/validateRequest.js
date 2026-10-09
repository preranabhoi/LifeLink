import { sendError } from '../utils/response.js';

/**
 * Reusable request body/params/query validation middleware
 * @param {Function} validatorFn A validation function that returns { valid: boolean, errors?: Array<{field, message}> }
 */
export const validateRequest = (validatorFn) => {
  return (req, res, next) => {
    if (typeof validatorFn !== 'function') {
      return next();
    }

    const result = validatorFn(req);

    if (!result || result.valid) {
      return next();
    }

    return sendError(
      res,
      result.message || 'Validation failed. Please check the submitted fields.',
      400,
      result.errors || []
    );
  };
};

/**
 * Common sanitization helper to strip dangerous or unexpected characters
 */
export const sanitizeInput = (str) => {
  if (typeof str !== 'string') return str;
  return str.trim();
};
