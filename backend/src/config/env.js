import 'dotenv/config';

const nodeEnv = process.env.NODE_ENV || 'development';
const isDev = nodeEnv === 'development';
const isProd = nodeEnv === 'production';

function required(name, { minBytes = 1 } = {}) {
  const value = process.env[name];
  if (!value || Buffer.byteLength(value, 'utf8') < minBytes) {
    throw new Error(`Missing or invalid required environment variable: ${name}`);
  }
  return value;
}

const databaseUrl = required('DATABASE_URL');
const jwtSecret = required('JWT_SECRET', { minBytes: 32 });
const corsOrigin = process.env.CORS_ORIGIN || (isDev
  ? 'http://localhost:3000,http://localhost:3001'
  : '');

if (isProd && !corsOrigin) {
  throw new Error('CORS_ORIGIN must be configured in production.');
}

const port = Number.parseInt(process.env.PORT || '5000', 10);
const maxFileSizeMb = Number.parseInt(process.env.MAX_FILE_SIZE_MB || '5', 10);
const rateLimitWindowMs = Number.parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10);
const rateLimitMax = Number.parseInt(process.env.RATE_LIMIT_MAX || '100', 10);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be a valid TCP port.');
}
if (!Number.isInteger(maxFileSizeMb) || maxFileSizeMb < 1 || maxFileSizeMb > 10) {
  throw new Error('MAX_FILE_SIZE_MB must be between 1 and 10.');
}

export const config = {
  nodeEnv,
  port,
  isDev,
  isProd,
  database: { url: databaseUrl },
  jwt: {
    secret: jwtSecret,
    expiresIn: process.env.JWT_EXPIRES_IN || '15m',
  },
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
  },
  cors: { origin: corsOrigin },
  rateLimit: {
    windowMs: Number.isInteger(rateLimitWindowMs) && rateLimitWindowMs > 0 ? rateLimitWindowMs : 900000,
    max: Number.isInteger(rateLimitMax) && rateLimitMax > 0 ? rateLimitMax : 100,
  },
  upload: { maxFileSizeMb },
};

export default config;
