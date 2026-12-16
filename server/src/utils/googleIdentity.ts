import { OAuth2Client } from 'google-auth-library';
import type { TokenPayload } from 'google-auth-library';
import validator from 'validator';
import { config } from '../config/env.js';
import { AppError } from './AppError.js';

interface GoogleTokenClient {
  verifyIdToken(options: { idToken: string; audience: string }): Promise<{ getPayload(): TokenPayload | undefined }>;
}

export interface VerifiedGoogleIdentity {
  googleId: string;
  email: string;
  name?: string;
}

export interface GoogleCredentialVerifier {
  verify(credential: string): Promise<VerifiedGoogleIdentity>;
}

/** Verifies Google ID tokens against the configured OAuth web client. */
export class GoogleIdentityVerifier implements GoogleCredentialVerifier {
  constructor(
    private readonly clientId: string | undefined = config.googleClientId,
    private readonly client: GoogleTokenClient = new OAuth2Client(),
  ) {}

  /** Verifies the token signature, audience, issuer, expiry, and verified email. */
  async verify(credential: string): Promise<VerifiedGoogleIdentity> {
    if (!this.clientId) {
      throw new AppError(503, 'GOOGLE_SIGN_IN_UNAVAILABLE', 'Google sign-in is not configured');
    }

    let payload;
    try {
      const ticket = await this.client.verifyIdToken({
        idToken: credential,
        audience: this.clientId,
      });
      payload = ticket.getPayload();
    } catch (error) {
      if (error instanceof Error && error.message.startsWith('Failed to retrieve verification certificates:')) {
        throw new AppError(503, 'GOOGLE_AUTH_UNAVAILABLE', 'Google sign-in is temporarily unavailable');
      }
      throw new AppError(401, 'INVALID_GOOGLE_CREDENTIAL', 'Google credential is invalid or expired');
    }

    const email = payload?.email ? validator.normalizeEmail(payload.email) : false;
    if (!payload?.sub || !email || payload.email_verified !== true) {
      throw new AppError(401, 'INVALID_GOOGLE_CREDENTIAL', 'Google credential is invalid or expired');
    }

    return {
      googleId: payload.sub,
      email,
      ...(payload.name ? { name: payload.name } : {}),
    };
  }
}

/** Shared verifier used by the production auth controller. */
export const googleCredentialVerifier = new GoogleIdentityVerifier();
