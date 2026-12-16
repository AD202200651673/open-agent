import 'dotenv/config';

type NodeEnvironment = 'development' | 'test' | 'production';

function readConfig() {
  const missing: string[] = [];
  const nodeEnv = process.env.NODE_ENV ?? 'development';
  const port = Number(process.env.PORT ?? 3000);
  const mongoUri = process.env.MONGO_URI;
  const accessSecret = process.env.JWT_ACCESS_SECRET;
  const refreshSecret = process.env.JWT_REFRESH_SECRET;
  const cohereApiKey = process.env.COHERE_API_KEY;
  const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim() || undefined;

  if (!['development', 'test', 'production'].includes(nodeEnv)) {
    missing.push('NODE_ENV must be development, test, or production');
  }
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    missing.push('PORT must be an integer between 1 and 65535');
  }
  if (!mongoUri) missing.push('MONGO_URI');
  if (!accessSecret || accessSecret.length < 32) {
    missing.push('JWT_ACCESS_SECRET (at least 32 characters)');
  }
  if (!refreshSecret || refreshSecret.length < 32) {
    missing.push('JWT_REFRESH_SECRET (at least 32 characters)');
  }
  if (accessSecret && refreshSecret && accessSecret === refreshSecret) {
    missing.push('JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must differ');
  }
  if (nodeEnv !== 'test' && !cohereApiKey) missing.push('COHERE_API_KEY');

  if (missing.length > 0) {
    throw new Error(`Invalid server configuration:\n- ${missing.join('\n- ')}`);
  }

  return Object.freeze({
    nodeEnv: nodeEnv as NodeEnvironment,
    port,
    mongoUri: mongoUri!,
    jwtAccessSecret: accessSecret!,
    jwtRefreshSecret: refreshSecret!,
    cohereApiKey,
    googleClientId,
  });
}

/** Validated configuration, loaded once when the server starts. */
export const config = readConfig();
