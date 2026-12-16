import { body } from 'express-validator';

/** Validates and normalizes registration input. */
export const registerValidators = [
  body('name').trim().isLength({ min: 1, max: 60 }).withMessage('Name must be 1–60 characters'),
  body('email').trim().isEmail().withMessage('Enter a valid email').normalizeEmail(),
  body('password').isLength({ min: 8, max: 72 }).withMessage('Password must be 8–72 characters'),
];

/** Validates and normalizes login input. */
export const loginValidators = [
  body('email').trim().isEmail().withMessage('Enter a valid email').normalizeEmail(),
  body('password').isString().notEmpty().withMessage('Password is required'),
];

/** Validates the Google Identity Services ID token sent for authentication. */
export const googleLoginValidators = [
  body('credential').isString().isLength({ min: 1, max: 8192 }).withMessage('Google credential is invalid'),
];
