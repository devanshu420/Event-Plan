import Notification from '../models/Notification.js';
import { sendTemplatedEmail } from './emailService.js';
import { sendWhatsAppMessage, ALLOWED_INITIAL_WHATSAPP_EVENTS } from './whatsappService.js';

export async function dispatchEmailNotification({
  userId = null,
  to,
  eventType,
  templateType,
  data = {},
  metadata = {},
}) {
  const log = await Notification.create({
    userId,
    eventType,
    channel: 'EMAIL',
    recipient: String(to || '').toLowerCase(),
    subject: data.subject || eventType,
    message: data.summary || eventType,
    status: 'PENDING',
    metadata: { templateType, ...metadata },
  });

  const result = await sendTemplatedEmail({ to, templateType, data });
  log.subject = result.subject || log.subject;
  log.message = result.message || log.message;
  log.status = result.sent ? 'SENT' : 'FAILED';
  log.providerMessageId = result.providerMessageId || null;
  log.error = result.error || null;
  log.sentAt = result.sent ? new Date() : null;
  await log.save();

  return { notification: log, result };
}

export async function dispatchWhatsAppNotification({
  userId = null,
  phone,
  eventType,
  otp = '',
  metadata = {},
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
    message: eventType === 'PASSWORD_CHANGED_ALERT' ? 'Password changed security alert' : 'WhatsApp authentication OTP',
    status: 'PENDING',
    metadata,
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
  return Notification.create({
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
}

export async function notifyPasswordChanged({ user, changedAt = new Date().toUTCString() }) {
  const results = {};

  if (user.email) {
    results.email = await dispatchEmailNotification({
      userId: user._id || user.id,
      to: user.email,
      eventType: 'PASSWORD_CHANGED',
      templateType: 'PASSWORD_CHANGED',
      data: { name: user.name, changedAt },
    });
  }

  if (user.phone && (user.isMobileVerified || user.phone.startsWith('+'))) {
    results.whatsapp = await dispatchWhatsAppNotification({
      userId: user._id || user.id,
      phone: user.phone,
      eventType: 'PASSWORD_CHANGED_ALERT',
      metadata: { name: user.name, changedAt },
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
