import { config } from '../config/env.js';

export const notFound = (_req, res) => {
  res.status(404).json({ success: false, message: 'Resource not found.' });
};

// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
  if (config.isDev) console.error('[ERROR]', err);

  if (err.code === 'P2002') {
    return res.status(409).json({ success: false, message: 'A record with these details already exists.' });
  }
  if (err.code === 'P2025') {
    return res.status(404).json({ success: false, message: 'Record not found.' });
  }
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return res.status(401).json({ success: false, message: 'Authentication token is invalid or expired.' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ success: false, message: 'Request payload is too large.' });
  }
  if (err.name === 'MulterError' && err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ success: false, message: 'Uploaded file is too large.' });
  }

  const statusCode = Number.isInteger(err.statusCode || err.status)
    ? (err.statusCode || err.status)
    : 500;
  const safeClientError = statusCode >= 400 && statusCode < 500;
  const message = config.isDev
    ? (err.message || 'Internal server error')
    : (safeClientError ? (err.message || 'Request could not be processed.') : 'Internal server error.');

  return res.status(statusCode).json({
    success: false,
    message,
    ...(config.isDev ? { stack: err.stack } : {}),
  });
};
