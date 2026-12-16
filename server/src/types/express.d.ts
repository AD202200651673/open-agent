import type { VerifiedGoogleIdentity } from './user.js';

declare global {
  namespace Express {
    interface User {
      googleIdentity?: VerifiedGoogleIdentity;
    }

    interface Request {
      userId?: string;
    }
  }
}

export {};
