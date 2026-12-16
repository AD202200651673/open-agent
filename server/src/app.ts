import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { buildAgent } from './agent/agent.js';
import { config } from './config/env.js';
import { authController as defaultAuthController } from './controller/auth.controller.js';
import { ChatController } from './controller/chat.controller.js';
import type { AuthController } from './controller/auth.controller.js';
import { errorMiddleware } from './middleware/error.middleware.js';
import { notFoundMiddleware } from './middleware/notFound.middleware.js';
import { createAuthRouter } from './routes/auth.routes.js';
import { createChatRouter } from './routes/chat.routes.js';
import { sendSuccess } from './utils/apiResponse.js';

/** Builds the Express application without opening a database connection or listening. */
export function createApp(deps: { buildAgent?: typeof buildAgent; authController?: AuthController } = {}) {
  const app = express();
  let agent: ReturnType<typeof buildAgent> | undefined;
  const getAgent = () => {
    if (!agent) agent = (deps.buildAgent ?? buildAgent)();
    return agent;
  };
  app.use(helmet());
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());
  if (config.nodeEnv !== 'test') {
    app.use(morgan(config.nodeEnv === 'development' ? 'dev' : 'combined'));
  }
  app.use('/api/auth', createAuthRouter(deps.authController ?? defaultAuthController));
  app.use('/api/chats', createChatRouter(new ChatController(getAgent)));
  app.get('/api/health', (_req, res) => sendSuccess(res, 200, 'Service is healthy', { status: 'ok' }));
  app.use(notFoundMiddleware);
  app.use(errorMiddleware);
  return app;
}
