import { sendError } from '../utils/response.js';

/**
 * 404 Route Not Found Middleware
 */
export const notFoundHandler = (req, res) => {
  return sendError(
    res,
    `Cannot ${req.method} ${req.originalUrl} - Route not found on LifeLink API`,
    404
  );
};
