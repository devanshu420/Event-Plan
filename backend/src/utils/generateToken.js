import crypto from 'crypto';
import jwt from 'jsonwebtoken';

const EPHEMERAL_SECRET = crypto.randomBytes(32).toString('hex');

export const AUTH_COOKIE_NAME = 'utsava_session';

export function getJwtSecret() {
  const envSecret = process.env.JWT_SECRET && process.env.JWT_SECRET.trim();
  return envSecret || EPHEMERAL_SECRET;
}

export function signAuthToken(user, rememberMe = true) {
  const expiresIn = rememberMe ? process.env.JWT_EXPIRES_IN || '7d' : '1d';
  return jwt.sign(
    {
      sub: String(user._id || user.id),
      role: user.role,
      tv: Number(user.tokenVersion || 0),
    },
    getJwtSecret(),
    { expiresIn }
  );
}

export function verifyAuthToken(token) {
  return jwt.verify(token, getJwtSecret());
}

function isSecureRequest(req) {
  if (process.env.NODE_ENV === 'production') return true;
  if (!req) return false;
  if (req.secure) return true;
  const proto = req.headers['x-forwarded-proto'];
  return typeof proto === 'string' && proto.split(',')[0].trim() === 'https';
}

export function setAuthCookie(res, req, token, rememberMe = true) {
  const secure = isSecureRequest(req);
  const maxAge = rememberMe ? 7 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000;

  const cookieOptions = {
    httpOnly: true,
    secure,
    sameSite: secure ? 'none' : 'lax',
    path: '/',
    maxAge,
  };

  if (secure) {
    cookieOptions.partitioned = true;
  }

  res.cookie(AUTH_COOKIE_NAME, token, cookieOptions);
}

export function clearAuthCookie(res, req) {
  const secure = isSecureRequest(req);
  const cookieOptions = {
    httpOnly: true,
    secure,
    sameSite: secure ? 'none' : 'lax',
    path: '/',
  };

  if (secure) {
    cookieOptions.partitioned = true;
  }

  res.clearCookie(AUTH_COOKIE_NAME, cookieOptions);
}
