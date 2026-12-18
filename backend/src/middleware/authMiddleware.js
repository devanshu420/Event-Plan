import ApiError from '../utils/ApiError.js';
import { AUTH_COOKIE_NAME, verifyAuthToken } from '../utils/generateToken.js';
import User from '../models/User.js';

function extractToken(req) {
  if (req.cookies && req.cookies[AUTH_COOKIE_NAME]) {
    return req.cookies[AUTH_COOKIE_NAME];
  }
  return null;
}

export async function protect(req, _res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      return next(new ApiError(401, 'Please sign in to access this resource.'));
    }

    let decoded;
    try {
      decoded = verifyAuthToken(token);
    } catch {
      return next(new ApiError(401, 'Your session has expired. Please sign in again.'));
    }

    const user = await User.findById(decoded.sub);
    if (!user || user.isActive === false || user.accountStatus !== 'ACTIVE') {
      return next(new ApiError(401, 'Account is unavailable or suspended.'));
    }

    if (!user.isEmailVerified) {
      return next(
        new ApiError(
          403,
          'Please verify your email address before accessing this resource.',
          [],
          'EMAIL_NOT_VERIFIED'
        )
      );
    }

    if (Number(decoded.tv || 0) !== Number(user.tokenVersion || 0)) {
      return next(
        new ApiError(401, 'Your session is no longer valid after a password update. Please sign in again.')
      );
    }

    req.user = user.toJSON();
    return next();
  } catch (error) {
    return next(error);
  }
}

export async function optionalAuth(req, _res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      req.user = null;
      return next();
    }
    try {
      const decoded = verifyAuthToken(token);
      const user = await User.findById(decoded.sub);
      if (
        user &&
        user.isActive !== false &&
        user.accountStatus === 'ACTIVE' &&
        user.isEmailVerified === true &&
        Number(decoded.tv || 0) === Number(user.tokenVersion || 0)
      ) {
        req.user = user.toJSON();
      } else {
        req.user = null;
      }
    } catch {
      req.user = null;
    }
    return next();
  } catch {
    req.user = null;
    return next();
  }
}
