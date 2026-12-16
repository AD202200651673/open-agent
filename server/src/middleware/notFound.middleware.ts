import type { RequestHandler } from 'express';
import { AppError } from '../utils/AppError.js';

/** Forwards unknown routes to the centralized error handler. */
export const notFoundMiddleware: RequestHandler = (_req, _res, next) => {
  next(new AppError(404, 'NOT_FOUND', 'Route not found'));
};
