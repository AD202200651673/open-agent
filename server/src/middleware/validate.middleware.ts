import type { RequestHandler } from 'express';
import { validationResult } from 'express-validator';
import { AppError } from '../utils/AppError.js';

/** Converts express-validator failures into a consistent validation error. */
export const validate: RequestHandler = (req, _res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const details = errors.array().map((error) => ({
      field: error.type === 'field' ? error.path : 'request',
      message: error.msg,
    }));
    next(new AppError(400, 'VALIDATION_ERROR', 'Please fix the highlighted fields', details));
    return;
  }
  next();
};
