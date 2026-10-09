/**
 * Standardized API Response Utilities
 * Enforces uniform response schema across all LifeLink endpoints.
 */

/**
 * Send standard successful JSON response
 * @param {object} res Express response object
 * @param {any} data Response payload
 * @param {string} message Human-readable success message
 * @param {number} statusCode HTTP status code (default 200)
 * @param {object} meta Optional pagination or metadata
 */
export const sendSuccess = (res, data = {}, message = 'Success', statusCode = 200, meta = undefined) => {
  const payload = {
    success: true,
    message,
    data,
    timestamp: new Date().toISOString(),
  };

  if (meta !== undefined) {
    payload.meta = meta;
  }

  return res.status(statusCode).json(payload);
};

/**
 * Send standard error JSON response
 * @param {object} res Express response object
 * @param {string} message Error message
 * @param {number} statusCode HTTP status code (default 500)
 * @param {any} errors Specific validation or field errors (array/object)
 */
export const sendError = (res, message = 'Internal Server Error', statusCode = 500, errors = undefined) => {
  const payload = {
    success: false,
    message,
    timestamp: new Date().toISOString(),
  };

  if (errors !== undefined) {
    payload.errors = errors;
  }

  return res.status(statusCode).json(payload);
};
