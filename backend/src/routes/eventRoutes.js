import { Router } from 'express';
import {
  addEventExpense,
  addEventPaymentMilestone,
  confirmEventBooking,
  createEvent,
  createEventFunction,
  getEventById,
  listEvents,
  updateEvent,
  updateEventFunction,
  updatePaymentMilestone,
} from '../controllers/eventController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';

const router = Router();

router.use(protect);

router.get('/', listEvents);
router.post('/', createEvent);
router.get('/:id', getEventById);
router.patch('/:id', updateEvent);

router.post('/:id/confirm', authorize('ADMIN', 'EVENT_MANAGER'), confirmEventBooking);
router.post('/:id/functions', authorize('ADMIN', 'EVENT_MANAGER', 'CUSTOMER'), createEventFunction);
router.patch('/functions/:functionId', authorize('ADMIN', 'EVENT_MANAGER'), updateEventFunction);

router.post('/:id/payments', authorize('ADMIN'), addEventPaymentMilestone);
router.patch('/payments/:paymentId', authorize('ADMIN'), updatePaymentMilestone);
router.post('/:id/expenses', authorize('ADMIN'), addEventExpense);

export default router;
