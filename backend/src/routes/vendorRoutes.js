import { Router } from 'express';
import {
  createVendorService,
  deleteVendorService,
  getMyAssignedEnquiries,
  getMyAssignments,
  getMyVendorProfile,
  getPublicVendorById,
  listPublicVendors,
  listVendorCategories,
  listMyVendorServices,
  respondToAssignment,
  submitVendorQuotation,
  updateMyAvailability,
  updateMyVendorProfile,
  updateVendorService,
} from '../controllers/vendorController.js';
import { optionalAuth, protect } from '../middleware/authMiddleware.js';
import { attachVendorProfile, authorize } from '../middleware/roleMiddleware.js';

const router = Router();

// Public vendor discovery (approved & active vendors only)
router.get('/categories', listVendorCategories);
router.get('/', listPublicVendors);

// Authenticated vendor portal routes
router.get('/me', protect, authorize('VENDOR', 'ADMIN'), attachVendorProfile, getMyVendorProfile);
router.patch('/me', protect, authorize('VENDOR', 'ADMIN'), attachVendorProfile, updateMyVendorProfile);

router.get('/me/services', protect, authorize('VENDOR', 'ADMIN'), attachVendorProfile, listMyVendorServices);
router.post('/services', protect, authorize('VENDOR', 'ADMIN'), attachVendorProfile, createVendorService);
router.patch('/services/:id', protect, authorize('VENDOR', 'ADMIN'), attachVendorProfile, updateVendorService);
router.delete('/services/:id', protect, authorize('VENDOR', 'ADMIN'), attachVendorProfile, deleteVendorService);

router.patch('/me/availability', protect, authorize('VENDOR', 'ADMIN'), attachVendorProfile, updateMyAvailability);
router.get('/me/enquiries', protect, authorize('VENDOR', 'ADMIN'), attachVendorProfile, getMyAssignedEnquiries);
router.get('/me/assignments', protect, authorize('VENDOR', 'ADMIN'), attachVendorProfile, getMyAssignments);
router.patch('/me/assignments/:eventId/respond', protect, authorize('VENDOR', 'ADMIN'), attachVendorProfile, respondToAssignment);
router.post('/me/quotations', protect, authorize('VENDOR', 'ADMIN'), attachVendorProfile, submitVendorQuotation);

// Public detail route (placed after /me routes so 'me' is never treated as :idOrSlug)
router.get('/:idOrSlug', optionalAuth, getPublicVendorById);

export default router;
