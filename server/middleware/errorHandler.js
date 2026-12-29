import { env } from '../config/env.js';

export function notFoundHandler(req, res) {
  return res.status(404).json({
    success: false,
    message: 'API endpoint not found.',
  });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  const statusCode = err?.statusCode || err?.status || 500;

  if (!env.isProd) {
    console.error('[API Error]', err);
  } else {
    console.error(`[API Error] ${statusCode}: ${err?.name || 'Error'}`);
  }

  // Handle CORS rejection cleanly
  if (err?.message === 'Not allowed by CORS') {
    return res.status(403).json({
      success: false,
      message: 'Origin not allowed.',
    });
  }

  // Handle malformed JSON body
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      message: 'Invalid JSON request body.',
    });
  }

  // Duplicate key (MongoDB)
  if (err?.code === 11000) {
    return res.status(409).json({
      success: false,
      message: 'An account with this email already exists.',
    });
  }

  const safeMessage =
    statusCode >= 500 && env.isProd
      ? 'Something went wrong on the server. Please try again later.'
      : err?.message || 'Unexpected error occurred.';

  return res.status(statusCode).json({
    success: false,
    message: safeMessage,
  });
}
