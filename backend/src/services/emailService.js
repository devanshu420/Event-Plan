import { getEmailConfig, getMailTransporter, resetMailTransporter } from '../config/email.js';
import { renderEmailTemplate } from '../templates/emails/emailTemplates.js';
import logger, { formatErrorDetails } from '../utils/logger.js';

const TRANSIENT_SEND_ERROR_CODES = new Set(['EDNS', 'EAI_AGAIN', 'ECONNRESET', 'ETIMEDOUT']);

const CONNECTION_ERROR_CODES = new Set([
  'ESOCKET',
  'ECONNECTION',
  'ECONNRESET',
  'ECONNREFUSED',
  'ETIMEDOUT',
  'EDNS',
  'EPROTOCOL',
]);

function htmlToPlainText(html = '') {
  return String(html)
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<\/(p|div|tr|h[1-6]|li|br)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

/**
 * Sends a templated email via the configured Nodemailer SMTP transporter.
 * Returns accurate delivery status:
 * - status: 'SENT' only when SMTP accepts at least the target recipient.
 * - status: 'FAILED' with mode 'smtp_unconfigured' when credentials are missing.
 * - status: 'FAILED' with mode 'smtp_error' on SMTP rejection or transport failure.
 * Never logs OTPs, verification/reset tokens, or SMTP passwords.
 */
export async function sendTemplatedEmail({ to, templateType, data = {}, requestId = null }) {
  const startedAt = Date.now();
  const normalizedTo = String(to || '').trim().toLowerCase();
  const cfg = getEmailConfig();
  const { subject, html } = renderEmailTemplate(templateType, data);
  const text = htmlToPlainText(html);

  const baseMeta = {
    recipient: normalizedTo || '(missing)',
    template: templateType,
    subject,
    requestId: requestId || undefined,
  };

  logger.info('EMAIL', 'Email sending started', baseMeta);

  if (!normalizedTo || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedTo)) {
    const durationMs = Date.now() - startedAt;
    logger.warn('EMAIL', 'Email aborted: missing or invalid recipient address', {
      ...baseMeta,
      durationMs,
    });
    return {
      sent: false,
      status: 'FAILED',
      mode: 'smtp_error',
      subject,
      message: `${templateType}: ${subject}`,
      providerMessageId: null,
      accepted: [],
      rejected: [],
      response: null,
      durationMs,
      error: 'Missing or invalid email recipient',
    };
  }

  const transporter = getMailTransporter();
  if (!transporter) {
    const durationMs = Date.now() - startedAt;
    logger.warn(
      'EMAIL',
      'SMTP is unconfigured; email was not sent.',
      {
        ...baseMeta,
        mode: 'smtp_unconfigured',
        missingEnvVars: cfg.missingVars,
        durationMs,
      }
    );
    return {
      sent: false,
      status: 'FAILED',
      mode: 'smtp_unconfigured',
      subject,
      message: `${templateType}: ${subject}`,
      providerMessageId: null,
      accepted: [],
      rejected: [],
      response: null,
      durationMs,
      error: cfg.missingVars?.length
        ? `SMTP credentials are missing (${cfg.missingVars.join(', ')})`
        : 'SMTP credentials are not configured',
    };
  }

  try {
    logger.info('EMAIL', 'Sending email through SMTP...', {
      ...baseMeta,
      from: cfg.from,
      host: cfg.host,
      port: cfg.port,
      secure: cfg.secure,
    });

    const mailPayload = {
      from: cfg.from,
      to: normalizedTo,
      subject,
      text,
      html,
    };

    let info;
    try {
      info = await transporter.sendMail(mailPayload);
    } catch (firstErr) {
      const isTransient =
        TRANSIENT_SEND_ERROR_CODES.has(firstErr?.code) || firstErr?.syscall === 'getaddrinfo';
      if (!isTransient) throw firstErr;

      logger.warn('EMAIL', `Transient SMTP send error (${firstErr?.code || firstErr?.message}); retrying once...`, {
        ...baseMeta,
      });
      resetMailTransporter(`transient_retry_${firstErr?.code || 'dns'}`);
      await new Promise((resolve) => setTimeout(resolve, 600));
      const retryTransporter = getMailTransporter({ forceRecreate: true });
      if (!retryTransporter) throw firstErr;
      info = await retryTransporter.sendMail(mailPayload);
    }

    const durationMs = Date.now() - startedAt;
    const accepted = Array.isArray(info?.accepted)
      ? info.accepted.map((a) => String(a).toLowerCase())
      : [];
    const rejected = Array.isArray(info?.rejected)
      ? info.rejected.map((r) => String(r).toLowerCase())
      : [];
    const providerMessageId = info?.messageId || null;
    const smtpResponse = info?.response || null;

    const recipientRejected = rejected.includes(normalizedTo);
    const recipientAccepted = accepted.length > 0 && !recipientRejected;

    if (!recipientAccepted) {
      logger.error('EMAIL', 'EMAIL REJECTED BY SMTP SERVER', {
        ...baseMeta,
        messageId: providerMessageId,
        accepted,
        rejected,
        response: smtpResponse,
        durationMs,
      });
      return {
        sent: false,
        status: 'FAILED',
        mode: 'smtp_error',
        subject,
        message: `${templateType}: ${subject}`,
        providerMessageId,
        accepted,
        rejected,
        response: smtpResponse,
        durationMs,
        error: recipientRejected
          ? `Recipient ${normalizedTo} was rejected by the SMTP server`
          : 'SMTP server did not accept any recipients',
      };
    }

    if (rejected.length > 0) {
      logger.warn('EMAIL', 'Some recipients were rejected by SMTP server', {
        ...baseMeta,
        messageId: providerMessageId,
        accepted,
        rejected,
        durationMs,
      });
    }

    logger.info('EMAIL', 'EMAIL SENT SUCCESSFULLY (accepted by SMTP server)', {
      ...baseMeta,
      messageId: providerMessageId,
      accepted,
      rejected,
      response: smtpResponse,
      durationMs,
    });

    return {
      sent: true,
      status: 'SENT',
      mode: 'smtp',
      subject,
      message: `${templateType}: ${subject}`,
      providerMessageId,
      accepted,
      rejected,
      response: smtpResponse,
      durationMs,
      error: null,
    };
  } catch (error) {
    const durationMs = Date.now() - startedAt;
    logger.error(
      'EMAIL',
      'EMAIL SENDING FAILED',
      formatErrorDetails(error, {
        ...baseMeta,
        host: cfg.host,
        port: cfg.port,
        secure: cfg.secure,
        requireTLS: cfg.requireTLS,
        durationMs,
      })
    );

    if (error?.code && CONNECTION_ERROR_CODES.has(error.code)) {
      resetMailTransporter(`send_error_${error.code}`);
    }

    return {
      sent: false,
      status: 'FAILED',
      mode: 'smtp_error',
      subject,
      message: `${templateType}: ${subject}`,
      providerMessageId: null,
      accepted: [],
      rejected: [],
      response: error?.response || null,
      errorCode: error?.code || null,
      command: error?.command || null,
      responseCode: error?.responseCode || null,
      durationMs,
      error: error?.message || 'SMTP delivery failed',
    };
  }
}
