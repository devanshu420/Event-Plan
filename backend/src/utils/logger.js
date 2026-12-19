const SENSITIVE_KEY_PATTERN =
  /password|passwd|smtp_?pass|pass$|otp|verificationtoken|resettoken|tokenhash|otphash|authtoken|accesstoken|refreshtoken|jwt|authorization|cookie|secret|privatekey|apikey|x-hub-signature/i;

function isDevelopment() {
  return process.env.NODE_ENV !== 'production';
}

export function sanitizeLogMeta(value, depth = 0) {
  if (value === null || value === undefined) return value;
  if (depth > 4) return '[TRUNCATED]';
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return value;
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (Array.isArray(value)) {
    return value.slice(0, 20).map((item) => sanitizeLogMeta(item, depth + 1));
  }
  if (typeof value === 'object') {
    const cleaned = {};
    for (const [key, val] of Object.entries(value)) {
      if (SENSITIVE_KEY_PATTERN.test(key)) {
        cleaned[key] = '[REDACTED]';
      } else {
        cleaned[key] = sanitizeLogMeta(val, depth + 1);
      }
    }
    return cleaned;
  }
  return String(value);
}

export function formatErrorDetails(error, extra = {}) {
  const details = {
    message: error?.message || String(error || 'Unknown error'),
    name: error?.name || undefined,
    code: error?.code || undefined,
    statusCode: error?.statusCode || undefined,
    command: error?.command || undefined,
    responseCode: error?.responseCode || undefined,
    response: error?.response || undefined,
    syscall: error?.syscall || undefined,
    address: error?.address || undefined,
    port: error?.port || undefined,
    ...sanitizeLogMeta(extra),
  };

  if (isDevelopment() && error?.stack) {
    details.stack = error.stack;
  }

  return Object.fromEntries(
    Object.entries(details).filter(([, val]) => val !== undefined && val !== '')
  );
}

function emit(level, tag, message, meta) {
  const prefix = `[${String(tag || 'APP').toUpperCase()}]`;
  const ts = new Date().toISOString();
  const line = `${ts} ${prefix} ${message}`;

  const logFn =
    level === 'error'
      ? console.error
      : level === 'warn'
      ? console.warn
      : console.log;

  if (meta !== undefined && meta !== null) {
    const safeMeta =
      meta instanceof Error ? formatErrorDetails(meta) : sanitizeLogMeta(meta);
    logFn(line, safeMeta);
  } else {
    logFn(line);
  }
}

export const logger = {
  info(tag, message, meta) {
    emit('info', tag, message, meta);
  },
  warn(tag, message, meta) {
    emit('warn', tag, message, meta);
  },
  error(tag, message, meta) {
    emit('error', tag, message, meta);
  },
  debug(tag, message, meta) {
    if (isDevelopment() && process.env.NODE_ENV !== 'test') {
      emit('debug', tag, message, meta);
    }
  },
};

export default logger;
