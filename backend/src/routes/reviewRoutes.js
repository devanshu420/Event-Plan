import { Router } from 'express';
import {
  checkReviewEligibility,
  createReview,
  getVendorReviews,
  reportReview,
  respondToReview,
  toggleHelpfulReview,
} from '../controllers/reviewController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/vendor/:vendorId', getVendorReviews);
router.get('/eligibility/:vendorId', protect, checkReviewEligibility);
router.post('/', protect, createReview);
router.patch('/:id/respond', protect, respondToReview);
router.post('/:id/helpful', protect, toggleHelpfulReview);
router.post('/:id/report', protect, reportReview);

export default router;
