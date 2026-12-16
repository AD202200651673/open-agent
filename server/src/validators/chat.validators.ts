import { body, param } from 'express-validator';

/** Validates the optional title used to create a chat. */
export const createChatValidators = [
  body('title').optional().trim().isLength({ min: 1, max: 80 }).withMessage('Title must be 1–80 characters'),
];

/** Validates a chat route identifier. */
export const chatIdValidators = [param('chatId').isMongoId().withMessage('Invalid chat id')];

/** Validates and trims a submitted message. */
export const createMessageValidators = [
  body('content').trim().isLength({ min: 1, max: 4000 }).withMessage('Message must be 1–4000 characters'),
];
