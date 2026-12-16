import type { ApiFieldError } from '../types/api.js';

/** Represents an expected HTTP failure with a stable API error code. */
export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string,
    public readonly details: ApiFieldError[] = [],
  ) {
    super(message);
    this.name = 'AppError';
  }
}
