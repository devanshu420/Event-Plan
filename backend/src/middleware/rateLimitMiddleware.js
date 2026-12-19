import { rateLimit } from 'express-rate-limit';

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please wait a few minutes and try again.',
    code: 'RATE_LIMIT_EXCEEDED',
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      details: [],
    },
  },
});

export const apiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Rate limit exceeded. Please try again shortly.',
    code: 'RATE_LIMIT_EXCEEDED',
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      details: [],
    },
  },
});

// Per-account failed login protection (bounded map to prevent unbounded memory growth)
const failedLoginMap = new Map();
const MAX_FAILED_ATTEMPTS = 6;
const LOCK_WINDOW_MS = 10 * 60 * 1000;
const MAX_MAP_SIZE = 10000;

function pruneExpiredLockouts(now = Date.now()) {
  if (failedLoginMap.size < MAX_MAP_SIZE) return;
  for (const [k, entry] of failedLoginMap.entries()) {
    if (!entry.lockUntil || now >= entry.lockUntil) {
      failedLoginMap.delete(k);
    }
  }
  // If still full, evict oldest entries
  while (failedLoginMap.size >= MAX_MAP_SIZE) {
    const firstKey = failedLoginMap.keys().next().value;
    if (!firstKey) break;
    failedLoginMap.delete(firstKey);
  }
}

export function checkLoginLockout(key) {
  const entry = failedLoginMap.get(key);
  if (!entry) return { locked: false };
  if (entry.lockUntil && Date.now() < entry.lockUntil) {
    const minutes = Math.ceil((entry.lockUntil - Date.now()) / 60000);
    return { locked: true, minutes };
  }
  if (entry.lockUntil && Date.now() >= entry.lockUntil) {
    failedLoginMap.delete(key);
  }
  return { locked: false };
}

export function recordFailedLogin(key) {
  pruneExpiredLockouts();
  const entry = failedLoginMap.get(key) || { count: 0, lockUntil: null };
  entry.count += 1;
  if (entry.count >= MAX_FAILED_ATTEMPTS) {
    entry.lockUntil = Date.now() + LOCK_WINDOW_MS;
  }
  failedLoginMap.set(key, entry);
}

export function clearFailedLogin(key) {
  failedLoginMap.delete(key);
}
