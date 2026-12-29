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
      message: 'Request blocked.',
    });
  }

  // Handle malformed JSON body
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      message: 'Invalid request.',
    });
  }

  // Duplicate key (MongoDB)
  if (err?.code === 11000) {
    return res.status(409).json({
      success: false,
      message: 'An account with this email already exists.',
    });
  }

  // Never leak internal server/DB/library error details to the UI (logs stay on server)
  const safeMessage =
    statusCode >= 500
      ? 'Something went wrong. Please try again later.'
      : err?.message || 'Unexpected error occurred.';

  return res.status(statusCode).json({
    success: false,
    message: safeMessage,
  });
}
