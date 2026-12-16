import type { RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

/** Verifies the bearer access token and places its subject on the request. */
export const requireAuth: RequestHandler = (req, _res, next) => {
  const authorization = req.get('authorization');
  const match = authorization?.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    next(new AppError(401, 'UNAUTHORIZED', 'Authentication is required'));
    return;
  }

  try {
    const payload = jwt.verify(match[1], config.jwtAccessSecret);
    if (typeof payload !== 'object' || typeof payload.sub !== 'string') {
      throw new AppError(401, 'INVALID_TOKEN', 'The access token is invalid');
    }
    req.userId = payload.sub;
    next();
  } catch (error) {
    next(error instanceof AppError ? error : new AppError(401, 'INVALID_TOKEN', 'The access token is invalid'));
  }
};
