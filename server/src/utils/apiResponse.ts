import type { Response } from 'express';
import type { ApiError, ApiSuccess, ApiFieldError } from '../types/api.js';

/** Sends a successful response using the shared API envelope. */
export function sendSuccess<T>(res: Response, statusCode: number, message: string, data: T): Response<ApiSuccess<T>> {
  return res.status(statusCode).json({ success: true, message, data });
}

/** Sends a failure response using the shared API envelope. */
export function sendError(
  res: Response,
  statusCode: number,
  code: string,
  message: string,
  details: ApiFieldError[] = [],
): Response<ApiError> {
  return res.status(statusCode).json({ success: false, message, error: { code, details } });
}
