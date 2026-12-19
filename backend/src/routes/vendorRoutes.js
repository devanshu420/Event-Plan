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
import {
  applyAsVendor,
  createVendorListing,
  createVendorPackage,
  deleteVendorListing,
  deleteVendorPackage,
  getPublicVendorListingById,
  listMyVendorListings,
  listMyVendorPackages,
  listPublicVendorListings,
  respondToVendorEnquiry,
  updateMyFunctionMappings,
  updateVendorListing,
  updateVendorPackage,
} from '../controllers/vendorListingsController.js';
import { optionalAuth, protect } from '../middleware/authMiddleware.js';
import { attachVendorProfile, authorize } from '../middleware/roleMiddleware.js';

const router = Router();

// Public vendor & listing discovery (approved & active only)
router.get('/categories', listVendorCategories);
router.get('/listings', listPublicVendorListings);
router.get('/listings/:idOrSlug', optionalAuth, getPublicVendorListingById);
router.get('/', listPublicVendors);

// Customer -> Vendor upgrade application
router.post('/apply', protect, applyAsVendor);

// Authenticated vendor portal routes
router.get('/me', protect, authorize('VENDOR', 'ADMIN'), attachVendorProfile, getMyVendorProfile);
router.patch('/me', protect, authorize('VENDOR', 'ADMIN'), attachVendorProfile, updateMyVendorProfile);

router.get('/me/listings', protect, authorize('VENDOR', 'ADMIN'), attachVendorProfile, listMyVendorListings);
router.post('/listings', protect, authorize('VENDOR', 'ADMIN'), attachVendorProfile, createVendorListing);
router.patch('/listings/:id', protect, authorize('VENDOR', 'ADMIN'), attachVendorProfile, updateVendorListing);
router.delete('/listings/:id', protect, authorize('VENDOR', 'ADMIN'), attachVendorProfile, deleteVendorListing);

router.get('/me/packages', protect, authorize('VENDOR', 'ADMIN'), attachVendorProfile, listMyVendorPackages);
router.post('/packages', protect, authorize('VENDOR', 'ADMIN'), attachVendorProfile, createVendorPackage);
router.patch('/packages/:id', protect, authorize('VENDOR', 'ADMIN'), attachVendorProfile, updateVendorPackage);
router.delete('/packages/:id', protect, authorize('VENDOR', 'ADMIN'), attachVendorProfile, deleteVendorPackage);

router.put('/me/functions', protect, authorize('VENDOR', 'ADMIN'), attachVendorProfile, updateMyFunctionMappings);

router.get('/me/services', protect, authorize('VENDOR', 'ADMIN'), attachVendorProfile, listMyVendorServices);
router.post('/services', protect, authorize('VENDOR', 'ADMIN'), attachVendorProfile, createVendorService);
router.patch('/services/:id', protect, authorize('VENDOR', 'ADMIN'), attachVendorProfile, updateVendorService);
router.delete('/services/:id', protect, authorize('VENDOR', 'ADMIN'), attachVendorProfile, deleteVendorService);

router.patch('/me/availability', protect, authorize('VENDOR', 'ADMIN'), attachVendorProfile, updateMyAvailability);
router.get('/me/enquiries', protect, authorize('VENDOR', 'ADMIN'), attachVendorProfile, getMyAssignedEnquiries);
router.patch('/me/enquiries/:id/respond', protect, authorize('VENDOR', 'ADMIN'), attachVendorProfile, respondToVendorEnquiry);
router.get('/me/assignments', protect, authorize('VENDOR', 'ADMIN'), attachVendorProfile, getMyAssignments);
router.patch('/me/assignments/:eventId/respond', protect, authorize('VENDOR', 'ADMIN'), attachVendorProfile, respondToAssignment);
router.post('/me/quotations', protect, authorize('VENDOR', 'ADMIN'), attachVendorProfile, submitVendorQuotation);

// Public detail route (placed after /me and /listings routes)
router.get('/:idOrSlug', optionalAuth, getPublicVendorById);

export default router;
