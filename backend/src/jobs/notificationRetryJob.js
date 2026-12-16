import Notification from '../models/Notification.js';
import { sendTemplatedEmail } from '../services/emailService.js';

export async function retryFailedEmailNotifications(maxRetries = 3) {
  const candidates = await Notification.find({
    channel: 'EMAIL',
    status: 'FAILED',
    retryCount: { $lt: maxRetries },
    'metadata.templateType': { $exists: true },
  })
    .sort({ createdAt: 1 })
    .limit(20);

  let retried = 0;
  let succeeded = 0;

  for (const item of candidates) {
    retried += 1;
    item.retryCount += 1;
    const res = await sendTemplatedEmail({
      to: item.recipient,
      templateType: item.metadata.templateType,
      data: item.metadata.templateData || { name: 'Guest', subject: item.subject, message: item.message },
    });

    if (res.sent) {
      item.status = 'SENT';
      item.sentAt = new Date();
      item.providerMessageId = res.providerMessageId;
      item.error = null;
      succeeded += 1;
    } else {
      item.error = res.error;
    }
    await item.save();
  }

  return { retried, succeeded };
}
