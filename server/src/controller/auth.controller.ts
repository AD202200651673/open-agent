import bcrypt from 'bcryptjs';
import type { RequestHandler } from 'express';
import { matchedData } from 'express-validator';
import jwt from 'jsonwebtoken';
import { Types } from 'mongoose';
import { config } from '../config/env.js';
import { userDAO } from '../DAO/user.dao.js';
import type { UserDAO } from '../DAO/user.dao.js';
import { AppError } from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import {
  createAccessToken,
  createRefreshToken,
  hashRefreshToken,
  refreshCookieName,
  refreshCookieOptions,
} from '../utils/tokens.js';
import type { LoginInput, PublicUser, RegisterInput } from '../types/user.js';

function publicUser(user: { _id: { toString(): string }; name: string; email: string }): PublicUser {
  return { id: user._id.toString(), name: user.name, email: user.email };
}

/** Handles registration, login, token rotation, logout, and the current-user endpoint. */
export class AuthController {
  constructor(private readonly users: UserDAO = userDAO) {}

  /** Registers a user and issues access and refresh tokens. */
  register: RequestHandler = async (req, res) => {
    const input = matchedData<RegisterInput>(req);
    const existing = await this.users.findByEmail(input.email);
    if (existing) throw new AppError(409, 'EMAIL_TAKEN', 'Email is already registered');

    const passwordHash = await bcrypt.hash(input.password, 12);
    const user = await this.users.create({ name: input.name, email: input.email, passwordHash });
    const accessToken = createAccessToken(user._id.toString());
    const refreshToken = createRefreshToken(user._id.toString());
    await this.users.updateRefreshToken(user._id.toString(), hashRefreshToken(refreshToken));
    res.cookie(refreshCookieName, refreshToken, refreshCookieOptions());
    sendSuccess(res, 201, 'Account created', { user: publicUser(user), accessToken });
  };

  /** Authenticates credentials without revealing which value was incorrect. */
  login: RequestHandler = async (req, res) => {
    const input = matchedData<LoginInput>(req);
    const user = await this.users.findByEmail(input.email, { includePassword: true });
    if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect');
    }

    const accessToken = createAccessToken(user._id.toString());
    const refreshToken = createRefreshToken(user._id.toString());
    await this.users.updateRefreshToken(user._id.toString(), hashRefreshToken(refreshToken));
    res.cookie(refreshCookieName, refreshToken, refreshCookieOptions());
    sendSuccess(res, 200, 'Login successful', { user: publicUser(user), accessToken });
  };

  /** Validates and rotates the persisted refresh token. */
  refresh: RequestHandler = async (req, res) => {
    const token: unknown = req.cookies?.[refreshCookieName];
    if (typeof token !== 'string') {
      throw new AppError(401, 'INVALID_TOKEN', 'The refresh token is invalid');
    }

    let subject: string | undefined;
    try {
      const payload = jwt.verify(token, config.jwtRefreshSecret);
      if (typeof payload === 'object' && typeof payload.sub === 'string') subject = payload.sub;
    } catch {
      const decoded = jwt.decode(token);
      if (
        typeof decoded === 'object' &&
        decoded !== null &&
        typeof decoded.sub === 'string' &&
        Types.ObjectId.isValid(decoded.sub)
      ) {
        await this.users.clearRefreshToken(decoded.sub);
      }
      throw new AppError(401, 'INVALID_TOKEN', 'The refresh token is invalid');
    }
    if (!subject || !Types.ObjectId.isValid(subject)) {
      throw new AppError(401, 'INVALID_TOKEN', 'The refresh token is invalid');
    }

    const account = await this.users.findById(subject, { includeRefreshToken: true });
    if (!account || account.refreshTokenHash !== hashRefreshToken(token)) {
      if (account) await this.users.clearRefreshToken(subject);
      throw new AppError(401, 'INVALID_TOKEN', 'The refresh token is invalid');
    }

    const accessToken = createAccessToken(subject);
    const refreshToken = createRefreshToken(subject);
    await this.users.updateRefreshToken(subject, hashRefreshToken(refreshToken));
    res.cookie(refreshCookieName, refreshToken, refreshCookieOptions());
    sendSuccess(res, 200, 'Session refreshed', { accessToken });
  };

  /** Clears a user's refresh-token hash when possible and expires the cookie. */
  logout: RequestHandler = async (req, res) => {
    const token: unknown = req.cookies?.[refreshCookieName];
    if (typeof token === 'string') {
      const decoded = jwt.decode(token);
      if (
        typeof decoded === 'object' &&
        decoded !== null &&
        typeof decoded.sub === 'string' &&
        Types.ObjectId.isValid(decoded.sub)
      ) {
        await this.users.clearRefreshToken(decoded.sub);
      }
    }
    res.clearCookie(refreshCookieName, refreshCookieOptions());
    sendSuccess(res, 200, 'Logged out', {});
  };

  /** Returns the authenticated user's public profile. */
  me: RequestHandler = async (req, res) => {
    const user = req.userId ? await this.users.findById(req.userId) : null;
    if (!user) throw new AppError(404, 'NOT_FOUND', 'User not found');
    sendSuccess(res, 200, 'Current user', { user: publicUser(user) });
  };
}

/** Shared controller for the production router. */
export const authController = new AuthController();
