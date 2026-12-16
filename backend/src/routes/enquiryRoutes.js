import { Router } from 'express';
import {
  createEnquiry,
  getEnquiryById,
  listEnquiries,
  updateEnquiryStatus,
} from '../controllers/enquiryController.js';
import { optionalAuth, protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';

const router = Router();

router.post('/', optionalAuth, createEnquiry);
router.get('/', protect, listEnquiries);
router.get('/:id', protect, getEnquiryById);
router.patch('/:id/status', protect, authorize('ADMIN', 'EVENT_MANAGER'), updateEnquiryStatus);

export default router;
