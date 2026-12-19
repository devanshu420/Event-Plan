import logger, { formatErrorDetails } from '../utils/logger.js';

function resolveDefaultErrorCode(statusCode) {
  if (statusCode === 400) return 'BAD_REQUEST';
  if (statusCode === 401) return 'UNAUTHORIZED';
  if (statusCode === 403) return 'FORBIDDEN';
  if (statusCode === 404) return 'NOT_FOUND';
  if (statusCode === 409) return 'CONFLICT';
  if (statusCode === 413) return 'PAYLOAD_TOO_LARGE';
  if (statusCode === 429) return 'RATE_LIMIT_EXCEEDED';
  if (statusCode === 502) return 'BAD_GATEWAY';
  if (statusCode === 503) return 'SERVICE_UNAVAILABLE';
  return 'INTERNAL_SERVER_ERROR';
}

export function notFoundHandler(req, res) {
  logger.warn('ERROR', `Route not found: ${req.method} ${req.originalUrl}`, {
    requestId: req.requestId,
  });
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
    error: {
      code: 'ROUTE_NOT_FOUND',
      details: [],
    },
    requestId: req.requestId || undefined,
  });
}

export function errorHandler(err, req, res, _next) {
  let statusCode = Number(err?.statusCode) || 500;
  let message = err?.message || 'An unexpected server error occurred.';
  let code = err?.code || undefined;
  let details = Array.isArray(err?.errors) ? err.errors : [];

  // Handle Mongoose duplicate key error without leaking DB internals
  if (err && err.code === 11000) {
    statusCode = 409;
    code = 'DUPLICATE_KEY';
    message = 'An account or record with those details already exists.';
  }

  // Handle Mongoose validation error cleanly
  if (err && err.name === 'ValidationError') {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    const entries = Object.values(err.errors || {});
    details = entries.map((e) => ({ path: e.path || '', message: e.message }));
    message = entries[0]?.message || 'Please check your submitted details.';
  }

  // Handle invalid ObjectId / CastError
  if (err && err.name === 'CastError') {
    statusCode = 400;
    code = 'INVALID_OBJECT_ID';
    message = 'Invalid identifier provided.';
  }

  // Handle JWT errors cleanly if forwarded
  if (err && err.name === 'TokenExpiredError') {
    statusCode = 401;
    code = 'TOKEN_EXPIRED';
    message = 'Your session has expired. Please sign in again.';
  } else if (err && (err.name === 'JsonWebTokenError' || err.name === 'NotBeforeError')) {
    statusCode = 401;
    code = 'INVALID_TOKEN';
    message = 'Invalid authentication token. Please sign in again.';
  }

  // Handle malformed JSON or oversized payloads
  if (err && err.type === 'entity.parse.failed') {
    statusCode = 400;
    code = 'INVALID_JSON';
    message = 'Invalid JSON payload in request body.';
  } else if (err && err.type === 'entity.too.large') {
    statusCode = 413;
    code = 'PAYLOAD_TOO_LARGE';
    message = 'Request payload exceeds the maximum allowed size.';
  }

  // Handle MongoDB connectivity / timeout errors
  if (
    err &&
    (err.name === 'MongoServerSelectionError' ||
      err.name === 'MongoNetworkError' ||
      err.name === 'MongoNetworkTimeoutError')
  ) {
    statusCode = 503;
    code = 'DATABASE_UNAVAILABLE';
    message = 'Database service is temporarily unavailable. Please try again shortly.';
  }

  const resolvedCode = String(code || resolveDefaultErrorCode(statusCode));

  const logMeta = formatErrorDetails(err, {
    requestId: req?.requestId,
    method: req?.method,
    path: req?.originalUrl,
    statusCode,
    code: resolvedCode,
    userId: req?.user?.id || undefined,
  });

  if (statusCode >= 500) {
    logger.error('ERROR', 'Controller execution failed (5xx)', logMeta);
  } else {
    logger.warn('ERROR', `Request rejected (${statusCode}): ${message}`, {
      requestId: req?.requestId,
      method: req?.method,
      path: req?.originalUrl,
      code: resolvedCode,
    });
  }

  const isProd = process.env.NODE_ENV === 'production';
  if (statusCode >= 500 && isProd) {
    message = 'Something went wrong on our end. Please try again shortly.';
    details = [];
  }

  res.status(statusCode).json({
    success: false,
    message,
    code: resolvedCode,
    errors: details.length ? details : undefined,
    error: {
      code: resolvedCode,
      details,
    },
    ...( !isProd && statusCode >= 500 && err?.stack ? { stack: err.stack } : {} ),
    requestId: req?.requestId || undefined,
  });
}
