import { Router } from 'express';
import {
  addQuotationVersion,
  approveQuotation,
  createQuotation,
  getQuotationById,
  listQuotations,
  rejectQuotation,
} from '../controllers/quotationController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';

const router = Router();

router.use(protect);

router.get('/', listQuotations);
router.post('/', authorize('ADMIN', 'EVENT_MANAGER'), createQuotation);
router.get('/:id', getQuotationById);
router.post('/:id/versions', authorize('ADMIN', 'EVENT_MANAGER'), addQuotationVersion);
router.post('/:id/approve', approveQuotation);
router.post('/:id/reject', rejectQuotation);

export default router;
