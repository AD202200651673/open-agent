import { describe, expect, it, vi } from 'vitest';
import { GoogleIdentityVerifier } from './googleIdentity.js';

describe('Google identity verification', () => {
  it('checks the configured audience and requires a verified email', async () => {
    const client = {
      verifyIdToken: vi.fn().mockResolvedValue({
        getPayload: () => ({
          sub: 'google-subject',
          email: 'Google.User@example.com',
          email_verified: true,
          name: 'Google User',
        }),
      }),
    };
    const verifier = new GoogleIdentityVerifier('web-client-id', client);

    await expect(verifier.verify('signed-token')).resolves.toEqual({
      googleId: 'google-subject',
      email: 'google.user@example.com',
      name: 'Google User',
    });
    expect(client.verifyIdToken).toHaveBeenCalledWith({
      idToken: 'signed-token',
      audience: 'web-client-id',
    });
  });

  it('rejects credentials without a verified email', async () => {
    const client = {
      verifyIdToken: vi.fn().mockResolvedValue({
        getPayload: () => ({
          sub: 'google-subject',
          email: 'google.user@example.com',
          email_verified: false,
        }),
      }),
    };
    const verifier = new GoogleIdentityVerifier('web-client-id', client);

    await expect(verifier.verify('signed-token')).rejects.toMatchObject({
      statusCode: 401,
      code: 'INVALID_GOOGLE_CREDENTIAL',
    });
  });

  it('returns an explicit unavailable error when no client ID is configured', async () => {
    const client = { verifyIdToken: vi.fn() };
    const verifier = new GoogleIdentityVerifier(undefined, client);

    await expect(verifier.verify('signed-token')).rejects.toMatchObject({
      statusCode: 503,
      code: 'GOOGLE_SIGN_IN_UNAVAILABLE',
    });
    expect(client.verifyIdToken).not.toHaveBeenCalled();
  });

  it('does not expose rejected token details and distinguishes certificate outages', async () => {
    const client = {
      verifyIdToken: vi.fn()
        .mockRejectedValueOnce(new Error('Invalid token signature: signed-token'))
        .mockRejectedValueOnce(new Error('Failed to retrieve verification certificates: network unavailable')),
    };
    const verifier = new GoogleIdentityVerifier('web-client-id', client);

    await expect(verifier.verify('signed-token')).rejects.toMatchObject({
      statusCode: 401,
      message: 'Google credential is invalid or expired',
    });
    await expect(verifier.verify('signed-token')).rejects.toMatchObject({
      statusCode: 503,
      code: 'GOOGLE_AUTH_UNAVAILABLE',
    });
  });
});
