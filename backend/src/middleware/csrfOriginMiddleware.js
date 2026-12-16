import ApiError from '../utils/ApiError.js';

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/**
 * Verifies same-origin or explicit X-Requested-With header on state-changing
 * requests to protect cookie-authenticated endpoints against CSRF.
 */
export function csrfOriginCheck(req, _res, next) {
  if (!MUTATING_METHODS.has(req.method)) {
    return next();
  }

  const origin = req.headers.origin;
  const requestedWith = req.headers['x-requested-with'];
  const host = (req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();

  if (requestedWith === 'XMLHttpRequest') {
    return next();
  }

  if (origin) {
    try {
      const originHost = new URL(origin).host;
      const allowedFrontend = process.env.FRONTEND_URL
        ? new URL(process.env.FRONTEND_URL).host
        : null;
      const allowedApp = process.env.APP_URL ? new URL(process.env.APP_URL).host : null;

      if (
        originHost === host ||
        (allowedFrontend && originHost === allowedFrontend) ||
        (allowedApp && originHost === allowedApp)
      ) {
        return next();
      }
    } catch {
      return next(new ApiError(403, 'Invalid request origin.'));
    }
    return next(new ApiError(403, 'Cross-origin request blocked.'));
  }

  return next();
}
