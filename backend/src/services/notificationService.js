import Notification from '../models/Notification.js';
import { sendTemplatedEmail } from './emailService.js';
import { sendWhatsAppMessage, ALLOWED_INITIAL_WHATSAPP_EVENTS } from './whatsappService.js';
import logger, { formatErrorDetails } from '../utils/logger.js';

export async function dispatchEmailNotification({
  userId = null,
  to,
  eventType,
  templateType,
  data = {},
  metadata = {},
  requestId = null,
}) {
  const safeRecipient = String(to || '').trim().toLowerCase();

  // Never persist OTPs or verification/reset tokens inside Notification metadata
  const log = await Notification.create({
    userId,
    eventType,
    channel: 'EMAIL',
    recipient: safeRecipient,
    subject: data.subject || eventType,
    message: data.summary || eventType,
    status: 'PENDING',
    metadata: {
      templateType,
      ...metadata,
      ...(requestId ? { requestId } : {}),
    },
  });

  const result = await sendTemplatedEmail({ to: safeRecipient, templateType, data, requestId });
  log.subject = result.subject || log.subject;
  log.message = result.message || log.message;
  log.status = result.sent ? 'SENT' : 'FAILED';
  log.providerMessageId = result.providerMessageId || null;
  log.error = result.error || null;
  log.sentAt = result.sent ? new Date() : null;
  log.metadata = {
    ...(log.metadata || {}),
    mode: result.mode,
    accepted: result.accepted || [],
    rejected: result.rejected || [],
    smtpResponse: result.response || null,
    durationMs: result.durationMs ?? null,
    errorCode: result.errorCode || null,
    responseCode: result.responseCode || null,
  };
  await log.save();

  if (!result.sent) {
    logger.warn('EMAIL', `Notification log recorded as FAILED for eventType=${eventType}`, {
      notificationId: String(log._id),
      recipient: safeRecipient,
      mode: result.mode,
      error: result.error,
      requestId: requestId || undefined,
    });
  }

  return { notification: log, result };
}

export async function dispatchWhatsAppNotification({
  userId = null,
  phone,
  eventType,
  otp = '',
  metadata = {},
  requestId = null,
}) {
  if (!ALLOWED_INITIAL_WHATSAPP_EVENTS.has(eventType)) {
    return {
      notification: null,
      result: {
        sent: false,
        skipped: true,
        status: 'FAILED',
        error: 'WHATSAPP_BUSINESS_NOTIFICATIONS_DISABLED',
      },
    };
  }

  const log = await Notification.create({
    userId,
    eventType,
    channel: 'WHATSAPP',
    recipient: String(phone || ''),
    subject: eventType,
    message:
      eventType === 'PASSWORD_CHANGED_ALERT'
        ? 'Password changed security alert'
        : 'WhatsApp authentication OTP',
    status: 'PENDING',
    metadata: { ...metadata, ...(requestId ? { requestId } : {}) },
  });

  const result = await sendWhatsAppMessage({
    eventType,
    phone,
    otp,
    metadata,
  });

  log.status = result.sent ? 'SENT' : 'FAILED';
  log.providerMessageId = result.providerMessageId || null;
  log.error = result.error || null;
  log.sentAt = result.sent ? new Date() : null;
  await log.save();

  if (!result.sent) {
    logger.warn('WHATSAPP', `WhatsApp notification FAILED for eventType=${eventType}`, {
      notificationId: String(log._id),
      error: result.error,
      requestId: requestId || undefined,
    });
  } else {
    logger.info('WHATSAPP', `WhatsApp notification accepted for eventType=${eventType}`, {
      notificationId: String(log._id),
      providerMessageId: result.providerMessageId || null,
      requestId: requestId || undefined,
    });
  }

  return { notification: log, result };
}

export async function createInAppNotification({
  userId,
  eventType,
  subject,
  message,
  metadata = {},
}) {
  if (!userId) return null;
  try {
    return await Notification.create({
      userId,
      eventType,
      channel: 'IN_APP',
      recipient: String(userId),
      subject,
      message,
      status: 'SENT',
      sentAt: new Date(),
      metadata,
    });
  } catch (error) {
    logger.error(
      'NOTIFICATION',
      'Failed to create in-app notification',
      formatErrorDetails(error, { eventType, userId: String(userId) })
    );
    throw error;
  }
}

export async function notifyPasswordChanged({
  user,
  changedAt = new Date().toUTCString(),
  requestId = null,
}) {
  const results = {};

  if (user.email) {
    results.email = await dispatchEmailNotification({
      userId: user._id || user.id,
      to: user.email,
      eventType: 'PASSWORD_CHANGED',
      templateType: 'PASSWORD_CHANGED',
      data: { name: user.name, changedAt },
      requestId,
    });
  }

  if (user.phone && (user.isMobileVerified || user.phone.startsWith('+'))) {
    results.whatsapp = await dispatchWhatsAppNotification({
      userId: user._id || user.id,
      phone: user.phone,
      eventType: 'PASSWORD_CHANGED_ALERT',
      metadata: { name: user.name, changedAt },
      requestId,
    });
  }

  await createInAppNotification({
    userId: user._id || user.id,
    eventType: 'PASSWORD_CHANGED',
    subject: 'Password Updated',
    message: 'Your account password was changed and previous sessions were invalidated.',
  });

  return results;
}
