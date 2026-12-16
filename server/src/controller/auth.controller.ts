import bcrypt from 'bcryptjs';
import type { RequestHandler, Response } from 'express';
import { matchedData } from 'express-validator';
import jwt from 'jsonwebtoken';
import { Types } from 'mongoose';
import { config } from '../config/env.js';
import { userDAO } from '../DAO/user.dao.js';
import type { UserDAO } from '../DAO/user.dao.js';
import { AppError } from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { googleCredentialVerifier } from '../utils/googleIdentity.js';
import type { GoogleCredentialVerifier, VerifiedGoogleIdentity } from '../utils/googleIdentity.js';
import {
  createAccessToken,
  createRefreshToken,
  hashRefreshToken,
  refreshCookieName,
  refreshCookieOptions,
} from '../utils/tokens.js';
import type { GoogleLoginInput, LoginInput, PublicUser, RegisterInput, User } from '../types/user.js';

function publicUser(user: { _id: { toString(): string }; name: string; email: string }): PublicUser {
  return { id: user._id.toString(), name: user.name, email: user.email };
}

function isDuplicateKeyError(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 11000;
}

/** Handles registration, login, token rotation, logout, and the current-user endpoint. */
export class AuthController {
  constructor(
    private readonly users: UserDAO = userDAO,
    private readonly googleVerifier: GoogleCredentialVerifier = googleCredentialVerifier,
  ) {}

  private async issueSession(res: Response, user: User, status: number, message: string): Promise<void> {
    const userId = user._id.toString();
    const accessToken = createAccessToken(userId);
    const refreshToken = createRefreshToken(userId);
    await this.users.updateRefreshToken(userId, hashRefreshToken(refreshToken));
    res.cookie(refreshCookieName, refreshToken, refreshCookieOptions());
    sendSuccess(res, status, message, { user: publicUser(user), accessToken });
  }

  private async linkGoogleAccount(email: string, identity: VerifiedGoogleIdentity): Promise<User> {
    try {
      const linked = await this.users.linkGoogleId(email, identity.googleId);
      if (linked) return linked;
    } catch (error) {
      if (!isDuplicateKeyError(error)) throw error;
    }

    const linkedElsewhere = await this.users.findByGoogleId(identity.googleId);
    if (linkedElsewhere) return linkedElsewhere;
    throw new AppError(409, 'GOOGLE_ACCOUNT_CONFLICT', 'This Google account could not be linked');
  }

  private async findOrCreateGoogleUser(
    identity: VerifiedGoogleIdentity,
  ): Promise<{ user: User; created: boolean }> {
    const linked = await this.users.findByGoogleId(identity.googleId);
    if (linked) return { user: linked, created: false };

    const existing = await this.users.findByEmail(identity.email, { includeGoogleId: true });
    if (existing) {
      if (existing.googleId === identity.googleId) return { user: existing, created: false };
      if (existing.googleId) {
        throw new AppError(409, 'GOOGLE_ACCOUNT_CONFLICT', 'This email is linked to a different Google account');
      }
      return { user: await this.linkGoogleAccount(existing.email, identity), created: false };
    }

    const suggestedName = identity.name?.trim() || identity.email.split('@')[0] || 'Google user';
    try {
      const user = await this.users.createWithGoogle({
        name: suggestedName.slice(0, 60),
        email: identity.email,
        googleId: identity.googleId,
      });
      return { user, created: true };
    } catch (error) {
      if (!isDuplicateKeyError(error)) throw error;

      const concurrentGoogleUser = await this.users.findByGoogleId(identity.googleId);
      if (concurrentGoogleUser) return { user: concurrentGoogleUser, created: false };

      const concurrentEmailUser = await this.users.findByEmail(identity.email, { includeGoogleId: true });
      if (!concurrentEmailUser) throw error;
      if (concurrentEmailUser.googleId === identity.googleId) {
        return { user: concurrentEmailUser, created: false };
      }
      if (concurrentEmailUser.googleId) {
        throw new AppError(409, 'GOOGLE_ACCOUNT_CONFLICT', 'This email is linked to a different Google account');
      }
      return { user: await this.linkGoogleAccount(concurrentEmailUser.email, identity), created: false };
    }
  }

  /** Registers a user and issues access and refresh tokens. */
  register: RequestHandler = async (req, res) => {
    const input = matchedData<RegisterInput>(req);
    const existing = await this.users.findByEmail(input.email);
    if (existing) throw new AppError(409, 'EMAIL_TAKEN', 'Email is already registered');

    const passwordHash = await bcrypt.hash(input.password, 12);
    const user = await this.users.create({ name: input.name, email: input.email, passwordHash });
    await this.issueSession(res, user, 201, 'Account created');
  };

  /** Authenticates credentials without revealing which value was incorrect. */
  login: RequestHandler = async (req, res) => {
    const input = matchedData<LoginInput>(req);
    const user = await this.users.findByEmail(input.email, { includePassword: true });
    if (!user?.passwordHash || !(await bcrypt.compare(input.password, user.passwordHash))) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect');
    }

    await this.issueSession(res, user, 200, 'Login successful');
  };

  /** Creates or finds an account from a verified Google identity and issues a session. */
  googleLogin: RequestHandler = async (req, res) => {
    const input = matchedData<GoogleLoginInput>(req);
    const identity = await this.googleVerifier.verify(input.credential);
    const { user, created } = await this.findOrCreateGoogleUser(identity);
    await this.issueSession(res, user, created ? 201 : 200, created ? 'Account created' : 'Login successful');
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
