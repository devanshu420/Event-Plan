import crypto from 'crypto';
import dns from 'dns';
import nodemailer from 'nodemailer';
import logger, { formatErrorDetails } from '../utils/logger.js';

try {
  dns.setDefaultResultOrder('ipv4first');
} catch {
  // Ignore on runtimes where setDefaultResultOrder is unsupported
}

const TRANSIENT_SMTP_CODES = new Set(['EDNS', 'EAI_AGAIN', 'ETIMEDOUT', 'ECONNRESET']);

let cachedTransporter = null;
let cachedConfigKey = '';
let lastConfigLogKey = '';

function hashForCacheKey(value) {
  return crypto.createHash('sha256').update(String(value || '')).digest('hex').slice(0, 16);
}

function resolvePortAndTls({ rawPort, rawSecure, rawRequireTls }) {
  const parsedPort = Number(rawPort || 587);
  const portValid = Number.isInteger(parsedPort) && parsedPort >= 1 && parsedPort <= 65535;
  const port = portValid ? parsedPort : 587;

  const secureEnv = String(rawSecure || '').trim().toLowerCase();
  const requireTlsEnv = String(rawRequireTls || '').trim().toLowerCase();

  let secure = secureEnv === 'true';
  let requireTLS = requireTlsEnv === 'true';
  let configAdjustedWarning = null;

  if (port === 465) {
    if (secureEnv === 'false') {
      configAdjustedWarning =
        'SMTP_PORT=465 requires implicit TLS (secure=true). Overriding SMTP_SECURE=false to true.';
    }
    secure = true;
    requireTLS = false;
  } else if (port === 587) {
    if (secureEnv === 'true') {
      configAdjustedWarning =
        'SMTP_PORT=587 uses STARTTLS (secure=false), not implicit TLS (secure=true). Overriding secure=false and enabling requireTLS=true to prevent SSL wrong version number errors.';
    }
    secure = false;
    requireTLS = requireTlsEnv !== 'false';
  } else if (secureEnv === '' && port === 2525) {
    secure = false;
    requireTLS = true;
  }

  return {
    port,
    portValid,
    secure,
    requireTLS,
    secureEnv,
    configAdjustedWarning,
  };
}

/**
 * Loads and validates SMTP configuration from environment variables.
 * Never logs or exposes SMTP passwords in diagnostic messages.
 */
export function getEmailConfig() {
  const host = (process.env.SMTP_HOST || '').trim();
  const user = (process.env.SMTP_USER || '').trim();
  const pass = (process.env.SMTP_PASS || '').trim();
  const from = (process.env.EMAIL_FROM || user || 'no-reply@utsava-events.local').trim();

  const {
    port,
    portValid,
    secure,
    requireTLS,
    secureEnv,
    configAdjustedWarning,
  } = resolvePortAndTls({
    rawPort: process.env.SMTP_PORT,
    rawSecure: process.env.SMTP_SECURE,
    rawRequireTls: process.env.SMTP_REQUIRE_TLS,
  });

  const tlsRejectUnauthorized =
    String(process.env.SMTP_TLS_REJECT_UNAUTHORIZED || 'true').trim().toLowerCase() !== 'false';
  const connectionTimeout = Math.max(3000, Number(process.env.SMTP_CONNECTION_TIMEOUT_MS || 15000));
  const greetingTimeout = Math.max(3000, Number(process.env.SMTP_GREETING_TIMEOUT_MS || 15000));
  const socketTimeout = Math.max(5000, Number(process.env.SMTP_SOCKET_TIMEOUT_MS || 20000));
  const usePool = String(process.env.SMTP_POOL || 'false').trim().toLowerCase() === 'true';
  const ipFamilyEnv = Number(process.env.SMTP_IP_FAMILY || 0);
  const family = ipFamilyEnv === 4 || ipFamilyEnv === 6 ? ipFamilyEnv : undefined;

  const missingVars = [];
  if (!host) missingVars.push('SMTP_HOST');
  if (!user) missingVars.push('SMTP_USER');
  if (!pass) missingVars.push('SMTP_PASS');

  const isConfigured = Boolean(host && portValid && user && pass);

  const cfgLogKey = `${host}:${port}:${secure}:${requireTLS}:${secureEnv}:${isConfigured}:${missingVars.join(',')}`;
  if (cfgLogKey !== lastConfigLogKey) {
    lastConfigLogKey = cfgLogKey;
    logger.info('SMTP', 'SMTP configuration loaded', {
      host: host || '(not set)',
      port,
      portValid,
      secure,
      requireTLS,
      pool: usePool,
      tlsRejectUnauthorized,
      from,
      credentialsConfigured: isConfigured ? 'YES' : 'NO',
      missingEnvVars: missingVars.length ? missingVars : undefined,
      environment: process.env.NODE_ENV || 'development',
    });

    if (configAdjustedWarning) {
      logger.warn('SMTP', configAdjustedWarning, {
        configuredPort: port,
        configuredSmtpSecure: secureEnv || '(unset)',
        effectiveSecure: secure,
        effectiveRequireTLS: requireTLS,
      });
    }

    if (!portValid) {
      logger.warn('SMTP', 'Invalid SMTP_PORT value detected; falling back to 587.', {
        rawPort: process.env.SMTP_PORT,
      });
    }
  }

  return {
    isConfigured,
    missingVars,
    host,
    port,
    portValid,
    secure,
    requireTLS,
    user,
    pass,
    from,
    tlsRejectUnauthorized,
    connectionTimeout,
    greetingTimeout,
    socketTimeout,
    usePool,
    family,
  };
}

/**
 * Closes and clears the cached Nodemailer transporter.
 */
export function resetMailTransporter(reason = 'manual_reset') {
  if (cachedTransporter) {
    logger.info('SMTP', 'Closing and resetting SMTP transporter', { reason });
    try {
      if (typeof cachedTransporter.close === 'function') {
        cachedTransporter.close();
      }
    } catch (error) {
      logger.warn('SMTP', 'Error while closing SMTP transporter', formatErrorDetails(error));
    }
  }
  cachedTransporter = null;
  cachedConfigKey = '';
}

/**
 * Returns a configured Nodemailer transporter instance, recreating it whenever
 * any SMTP connection setting or credential fingerprint changes.
 */
export function getMailTransporter({ forceRecreate = false } = {}) {
  const cfg = getEmailConfig();
  if (!cfg.isConfigured) {
    if (cachedTransporter) {
      resetMailTransporter('credentials_removed');
    }
    logger.warn('SMTP', 'SMTP credentials are missing or incomplete; transporter not initialized.', {
      credentialsConfigured: 'NO',
      missingEnvVars: cfg.missingVars,
    });
    return null;
  }

  const key = [
    cfg.host,
    cfg.port,
    cfg.secure,
    cfg.requireTLS,
    cfg.user,
    cfg.from,
    cfg.tlsRejectUnauthorized,
    cfg.usePool,
    cfg.family || 'auto',
    hashForCacheKey(cfg.pass),
  ].join('|');

  if (forceRecreate || !cachedTransporter || cachedConfigKey !== key) {
    if (cachedTransporter) {
      logger.info('SMTP', 'Recreating SMTP transporter', {
        reason: forceRecreate ? 'forced_recreate' : 'config_changed',
      });
      try {
        if (typeof cachedTransporter.close === 'function') {
          cachedTransporter.close();
        }
      } catch {
        // Ignore close errors during transporter replacement
      }
    }

    logger.info('SMTP', 'Initializing SMTP transporter...', {
      host: cfg.host,
      port: cfg.port,
      secure: cfg.secure,
      requireTLS: cfg.requireTLS,
      pool: cfg.usePool,
      authUser: cfg.user,
      credentialsConfigured: 'YES',
    });

    const transportOptions = {
      host: cfg.host,
      port: cfg.port,
      secure: cfg.secure,
      requireTLS: cfg.requireTLS,
      pool: cfg.usePool,
      auth: {
        user: cfg.user,
        pass: cfg.pass,
      },
      connectionTimeout: cfg.connectionTimeout,
      greetingTimeout: cfg.greetingTimeout,
      socketTimeout: cfg.socketTimeout,
      tls: {
        minVersion: 'TLSv1.2',
        rejectUnauthorized: cfg.tlsRejectUnauthorized,
      },
    };

    if (cfg.family) {
      transportOptions.family = cfg.family;
    }

    const transporter = nodemailer.createTransport(transportOptions);

    if (typeof transporter.on === 'function') {
      transporter.on('error', (error) => {
        logger.error(
          'SMTP',
          'SMTP transporter connection error event',
          formatErrorDetails(error)
        );
      });
    }

    cachedTransporter = transporter;
    cachedConfigKey = key;
    logger.info('SMTP', 'SMTP transporter initialized', {
      host: cfg.host,
      port: cfg.port,
      secure: cfg.secure,
      requireTLS: cfg.requireTLS,
    });
  }

  return cachedTransporter;
}

/**
 * Verifies live SMTP connectivity and authentication against the configured server.
 */
export async function verifyMailTransporter({ forceRecreate = false } = {}) {
  const cfg = getEmailConfig();
  if (!cfg.isConfigured) {
    logger.warn('SMTP', 'Skipping SMTP verification: SMTP credentials not configured.', {
      missingEnvVars: cfg.missingVars,
    });
    return {
      ok: false,
      status: 'FAILED',
      mode: 'smtp_unconfigured',
      error: `Missing SMTP environment variables: ${cfg.missingVars.join(', ')}`,
      missingVars: cfg.missingVars,
      durationMs: 0,
    };
  }

  const transporter = getMailTransporter({ forceRecreate });
  if (!transporter) {
    return {
      ok: false,
      status: 'FAILED',
      mode: 'smtp_unconfigured',
      error: 'SMTP transporter could not be initialized',
      durationMs: 0,
    };
  }

  const startedAt = Date.now();
  logger.info('SMTP', 'Verifying SMTP connection...', {
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    requireTLS: cfg.requireTLS,
  });

  const maxAttempts = 2;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      await transporter.verify();
      const durationMs = Date.now() - startedAt;
      logger.info('SMTP', 'SMTP CONNECTION SUCCESSFUL', {
        host: cfg.host,
        port: cfg.port,
        secure: cfg.secure,
        durationMs,
        attempt,
      });
      return {
        ok: true,
        status: 'CONNECTED',
        mode: 'smtp',
        error: null,
        durationMs,
      };
    } catch (error) {
      const isTransient = TRANSIENT_SMTP_CODES.has(error?.code) || error?.syscall === 'getaddrinfo';
      if (attempt < maxAttempts && isTransient) {
        logger.warn('SMTP', `Transient SMTP verification error (${error?.code || error?.message}); retrying once...`, {
          host: cfg.host,
          port: cfg.port,
          attempt,
        });
        await new Promise((resolve) => setTimeout(resolve, 600));
        continue;
      }

      const durationMs = Date.now() - startedAt;
      const hint =
        error?.code === 'EDNS' || error?.syscall === 'getaddrinfo'
          ? 'DNS lookup failed for SMTP_HOST — check outbound internet/DNS connectivity.'
          : undefined;
      logger.error(
        'SMTP',
        'SMTP CONNECTION FAILED',
        formatErrorDetails(error, {
          host: cfg.host,
          port: cfg.port,
          secure: cfg.secure,
          requireTLS: cfg.requireTLS,
          durationMs,
          hint,
        })
      );
      resetMailTransporter('verify_failed');
      return {
        ok: false,
        status: 'FAILED',
        mode: 'smtp_error',
        error: error?.message || 'SMTP connection verification failed',
        errorCode: error?.code || null,
        responseCode: error?.responseCode || null,
        durationMs,
      };
    }
  }
}
