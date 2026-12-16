import { createHash, randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';

const REFRESH_COOKIE = 'refresh_token';
const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/** Issues a 15-minute bearer access token for a user. */
export function createAccessToken(userId: string): string {
  return jwt.sign({ sub: userId }, config.jwtAccessSecret, { expiresIn: '15m' });
}

/** Issues a refresh token with a unique rotation identifier. */
export function createRefreshToken(userId: string): string {
  return jwt.sign({ sub: userId, jti: randomUUID() }, config.jwtRefreshSecret, { expiresIn: '7d' });
}

/** Returns the SHA-256 digest persisted for refresh-token validation. */
export function hashRefreshToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

/** Returns standard refresh-cookie settings. */
export function refreshCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: config.nodeEnv === 'production',
    path: '/api/auth',
    maxAge: REFRESH_TTL_MS,
  };
}

/** Exposes the canonical refresh cookie name to auth routes. */
export const refreshCookieName = REFRESH_COOKIE;
