import crypto from 'crypto';
import { getWhatsAppConfig } from '../config/whatsapp.js';
import { toWhatsAppRecipient } from '../utils/sanitize.js';
import logger, { formatErrorDetails } from '../utils/logger.js';

/**
 * Policy enforcement:
 * Initial release permits WhatsApp ONLY for:
 *   1. MOBILE_LOGIN_OTP
 *   2. FORGOT_PASSWORD_OTP
 *   3. PASSWORD_CHANGED_ALERT
 * Ordinary business notifications remain disabled until explicitly enabled in a future phase.
 */
export const ALLOWED_INITIAL_WHATSAPP_EVENTS = new Set([
  'MOBILE_LOGIN_OTP',
  'FORGOT_PASSWORD_OTP',
  'PASSWORD_CHANGED_ALERT',
]);

export async function sendWhatsAppMessage({ eventType, phone, otp, metadata = {} }) {
  if (!ALLOWED_INITIAL_WHATSAPP_EVENTS.has(eventType)) {
    return {
      sent: false,
      skipped: true,
      status: 'FAILED',
      error: 'WHATSAPP_BUSINESS_NOTIFICATIONS_DISABLED',
      providerMessageId: null,
    };
  }

  const cfg = getWhatsAppConfig();
  const recipient = toWhatsAppRecipient(phone);

  if (!recipient) {
    return {
      sent: false,
      status: 'FAILED',
      error: 'Invalid recipient phone number',
      providerMessageId: null,
    };
  }

  if (!cfg.isConfigured) {
    return {
      sent: false,
      status: 'FAILED',
      mode: 'whatsapp_unconfigured',
      error: 'Meta WhatsApp Cloud API credentials are not configured',
      providerMessageId: null,
    };
  }

  const isOtpEvent =
    eventType === 'MOBILE_LOGIN_OTP' || eventType === 'FORGOT_PASSWORD_OTP';
  const templateName = isOtpEvent
    ? cfg.otpTemplateName
    : cfg.passwordChangeTemplateName;

  if (!templateName) {
    return {
      sent: false,
      status: 'FAILED',
      mode: 'whatsapp_template_missing',
      error: `Missing Meta WhatsApp template name for ${eventType}`,
      providerMessageId: null,
    };
  }

  const components = isOtpEvent
    ? [
        {
          type: 'body',
          parameters: [{ type: 'text', text: String(otp || '') }],
        },
        {
          type: 'button',
          sub_type: 'url',
          index: '0',
          parameters: [{ type: 'text', text: String(otp || '') }],
        },
      ]
    : [
        {
          type: 'body',
          parameters: [
            { type: 'text', text: String(metadata.name || 'Customer') },
            { type: 'text', text: String(metadata.changedAt || new Date().toISOString()) },
          ],
        },
      ];

  const payload = {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to: recipient,
    type: 'template',
    template: {
      name: templateName,
      language: { code: metadata.languageCode || 'en_US' },
      components,
    },
  };

  try {
    const response = await fetch(
      `${cfg.graphBaseUrl}/${cfg.phoneNumberId}/messages`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${cfg.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(10000),
      }
    );

    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data?.messages?.[0]?.id) {
      const errMsg = data?.error?.message || `WhatsApp API error (${response.status})`;
      logger.warn('WHATSAPP', 'Meta WhatsApp API returned an error', {
        eventType,
        status: response.status,
        error: errMsg,
      });
      return {
        sent: false,
        status: 'FAILED',
        mode: 'whatsapp_api_error',
        error: errMsg,
        providerMessageId: null,
      };
    }

    return {
      sent: true,
      status: 'SENT',
      mode: 'whatsapp_cloud_api',
      providerMessageId: data.messages[0].id,
      error: null,
    };
  } catch (error) {
    logger.error('WHATSAPP', 'Failed to reach Meta WhatsApp Cloud API', formatErrorDetails(error, { eventType }));
    return {
      sent: false,
      status: 'FAILED',
      mode: 'whatsapp_network_error',
      error: error.message || 'Failed to contact Meta WhatsApp Cloud API',
      providerMessageId: null,
    };
  }
}

export function verifyWhatsAppWebhookSignature(rawBody, signatureHeader) {
  const cfg = getWhatsAppConfig();
  if (!cfg.appSecret) return false;
  if (!signatureHeader || !signatureHeader.startsWith('sha256=')) return false;

  const expected =
    'sha256=' +
    crypto
      .createHmac('sha256', cfg.appSecret)
      .update(rawBody)
      .digest('hex');

  const bufA = Buffer.from(expected, 'utf8');
  const bufB = Buffer.from(signatureHeader, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}
