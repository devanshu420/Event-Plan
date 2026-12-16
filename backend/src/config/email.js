import nodemailer from 'nodemailer';

let cachedTransporter = null;
let cachedConfigKey = '';

export function getEmailConfig() {
  const host = (process.env.SMTP_HOST || '').trim();
  const port = Number(process.env.SMTP_PORT || 587);
  const secureEnv = String(process.env.SMTP_SECURE || '').trim().toLowerCase();
  const secure = secureEnv === 'true' || port === 465;
  const user = (process.env.SMTP_USER || '').trim();
  const pass = (process.env.SMTP_PASS || '').trim();
  const from = (process.env.EMAIL_FROM || user || 'no-reply@utsava-events.local').trim();

  // Support Gmail service fallback only when user & pass exist and SMTP_HOST is explicitly smtp.gmail.com
  const isConfigured = Boolean(host && user && pass);

  return {
    isConfigured,
    host,
    port,
    secure,
    user,
    pass,
    from,
  };
}

export function getMailTransporter() {
  const cfg = getEmailConfig();
  if (!cfg.isConfigured) {
    return null;
  }

  const key = `${cfg.host}:${cfg.port}:${cfg.secure}:${cfg.user}`;
  if (!cachedTransporter || cachedConfigKey !== key) {
    cachedTransporter = nodemailer.createTransport({
      host: cfg.host,
      port: cfg.port,
      secure: cfg.secure,
      auth: {
        user: cfg.user,
        pass: cfg.pass,
      },
    });
    cachedConfigKey = key;
  }

  return cachedTransporter;
}
