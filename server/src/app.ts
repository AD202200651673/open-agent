import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { config } from './config/env.js';
import { errorMiddleware } from './middleware/error.middleware.js';
import { notFoundMiddleware } from './middleware/notFound.middleware.js';
import { createAuthRouter } from './routes/auth.routes.js';
import { sendSuccess } from './utils/apiResponse.js';

/** Builds the Express application without opening a database connection or listening. */
export function createApp() {
  const app = express();
  app.use(helmet());
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());
  if (config.nodeEnv !== 'test') {
    app.use(morgan(config.nodeEnv === 'development' ? 'dev' : 'combined'));
  }
  app.use('/api/auth', createAuthRouter());
  app.get('/api/health', (_req, res) => sendSuccess(res, 200, 'Service is healthy', { status: 'ok' }));
  app.use(notFoundMiddleware);
  app.use(errorMiddleware);
  return app;
}
