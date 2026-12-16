import mongoose from 'mongoose';
import { createApp } from './app.js';
import { config } from './config/env.js';

/** Connects to MongoDB, starts HTTP, and closes resources on termination. */
async function main() {
  await mongoose.connect(config.mongoUri);
  const server = createApp().listen(config.port, () => {
    console.info(`Server listening on port ${config.port}`);
  });

  const shutdown = () => {
    server.close(() => void mongoose.disconnect());
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

process.on('unhandledRejection', (error) => {
  console.error(error);
  process.exit(1);
});
process.on('uncaughtException', (error) => {
  console.error(error);
  process.exit(1);
});

void main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
