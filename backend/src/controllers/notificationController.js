import Notification from '../models/Notification.js';
import ApiError from '../utils/ApiError.js';
import { getWhatsAppConfig } from '../config/whatsapp.js';
import { verifyWhatsAppWebhookSignature } from '../services/whatsappService.js';

export async function getMyNotifications(req, res, next) {
  try {
    const notifications = await Notification.find({
      userId: req.user.id,
      channel: { $in: ['IN_APP', 'EMAIL'] },
    })
      .sort({ createdAt: -1 })
      .limit(50);

    const unreadCount = notifications.filter((n) => !n.readAt).length;
    return res.status(200).json({ success: true, notifications, unreadCount });
  } catch (error) {
    return next(error);
  }
}

export async function markNotificationRead(req, res, next) {
  try {
    const notification = await Notification.findOne({
      _id: req.params.id,
      userId: req.user.id,
    });
    if (!notification) return next(new ApiError(404, 'Notification not found.'));
    notification.readAt = new Date();
    if (notification.channel === 'IN_APP') {
      notification.status = 'READ';
    }
    await notification.save();
    return res.status(200).json({ success: true, notification });
  } catch (error) {
    return next(error);
  }
}

export function verifyWhatsAppWebhook(req, res) {
  const cfg = getWhatsAppConfig();
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe' && cfg.webhookVerifyToken && token === cfg.webhookVerifyToken) {
    return res.status(200).send(String(challenge || ''));
  }
  return res.status(403).json({ success: false, message: 'Webhook verification failed.' });
}

export async function handleWhatsAppWebhook(req, res, next) {
  try {
    const signature = req.headers['x-hub-signature-256'];
    const rawBody = req.rawBody || Buffer.from(JSON.stringify(req.body || {}));

    if (!verifyWhatsAppWebhookSignature(rawBody, signature)) {
      return next(new ApiError(403, 'Invalid WhatsApp webhook signature.'));
    }

    const entries = req.body?.entry || [];
    for (const entry of entries) {
      for (const change of entry?.changes || []) {
        for (const statusObj of change?.value?.statuses || []) {
          const msgId = statusObj.id;
          const waStatus = String(statusObj.status || '').toUpperCase();
          if (!msgId) continue;

          const update = {};
          if (waStatus === 'DELIVERED') {
            update.status = 'DELIVERED';
            update.deliveredAt = new Date();
          } else if (waStatus === 'READ') {
            update.status = 'READ';
            update.readAt = new Date();
          } else if (waStatus === 'FAILED') {
            update.status = 'FAILED';
            update.error = statusObj.errors?.[0]?.title || 'WhatsApp delivery failed';
          }

          if (Object.keys(update).length > 0) {
            await Notification.updateOne({ providerMessageId: msgId }, { $set: update });
          }
        }
      }
    }

    return res.status(200).json({ received: true });
  } catch (error) {
    return next(error);
  }
}
