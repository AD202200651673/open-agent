import { Router } from 'express';
import type { ChatController } from '../controller/chat.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  chatIdValidators,
  createChatValidators,
  createMessageValidators,
} from '../validators/chat.validators.js';

/** Creates the authenticated chat route group. */
export function createChatRouter(controller: ChatController): Router {
  const router = Router();
  router.use(requireAuth);
  router.post('/', createChatValidators, validate, controller.create);
  router.get('/', controller.list);
  router.get('/:chatId/messages', chatIdValidators, validate, controller.listMessages);
  router.post('/:chatId/messages', chatIdValidators, createMessageValidators, validate, controller.sendMessage);
  router.get('/:chatId', chatIdValidators, validate, controller.get);
  return router;
}
