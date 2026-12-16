import { Router } from 'express';
import {
  getMyNotifications,
  handleWhatsAppWebhook,
  markNotificationRead,
  verifyWhatsAppWebhook,
} from '../controllers/notificationController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/whatsapp/webhook', verifyWhatsAppWebhook);
router.post('/whatsapp/webhook', handleWhatsAppWebhook);

router.get('/me', protect, getMyNotifications);
router.patch('/:id/read', protect, markNotificationRead);

export default router;
