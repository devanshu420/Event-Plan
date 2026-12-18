export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'An unexpected server error occurred.';

  // Handle Mongoose duplicate key error without leaking DB internals
  if (err && err.code === 11000) {
    statusCode = 409;
    message = 'An account or record with those details already exists.';
  }

  // Handle Mongoose validation error cleanly
  if (err && err.name === 'ValidationError') {
    statusCode = 400;
    const messages = Object.values(err.errors || {}).map((e) => e.message);
    message = messages[0] || 'Please check your submitted details.';
  }

  // Handle invalid ObjectId
  if (err && err.name === 'CastError') {
    statusCode = 400;
    message = 'Invalid identifier provided.';
  }

  if (statusCode >= 500 && process.env.NODE_ENV === 'production') {
    message = 'Something went wrong on our end. Please try again shortly.';
  }

  res.status(statusCode).json({
    success: false,
    message,
    code: err.code || undefined,
    errors: err.errors && err.errors.length ? err.errors : undefined,
  });
}
