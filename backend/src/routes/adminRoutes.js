import { Router } from 'express';
import {
  activateVendor,
  adminUpdateVendor,
  approveVendor,
  getAdminOverview,
  getAdminVendorById,
  getSiteContent,
  listAdminVendors,
  listAuditLogs,
  listNotificationLogs,
  listPendingVendors,
  markVendorUnderReview,
  rejectVendor,
  retryNotifications,
  suspendVendor,
  updateSiteContent,
  updateUserAccountStatus,
  updateUserRole,
} from '../controllers/adminController.js';
import {
  adminCreateBanner,
  adminCreateCategory,
  adminCreateCollection,
  adminCreateLocation,
  adminDeleteBanner,
  adminDeleteCategory,
  adminDeleteCollection,
  adminGetCmsOverview,
  adminListCategories,
  adminListListings,
  adminListWeddingFunctions,
  adminModerateListing,
  adminRequestVendorInfo,
  adminToggleVendorFeatured,
  adminUpdateBanner,
  adminUpdateCategory,
  adminUpdateCollection,
  adminUpdateSection,
  adminUpdateWeddingFunction,
} from '../controllers/adminMarketplaceController.js';
import { adminModerateReview } from '../controllers/reviewController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';

const router = Router();

router.use(protect, authorize('ADMIN'));

router.get('/overview', getAdminOverview);

router.get('/vendors', listAdminVendors);
router.get('/vendors/pending', listPendingVendors);
router.get('/vendors/:id', getAdminVendorById);
router.patch('/vendors/:id', adminUpdateVendor);
router.patch('/vendors/:id/review', markVendorUnderReview);
router.patch('/vendors/:id/approve', approveVendor);
router.patch('/vendors/:id/reject', rejectVendor);
router.patch('/vendors/:id/suspend', suspendVendor);
router.patch('/vendors/:id/activate', activateVendor);
router.patch('/vendors/:id/feature', adminToggleVendorFeatured);
router.post('/vendors/:id/request-info', adminRequestVendorInfo);

router.get('/categories', adminListCategories);
router.post('/categories', adminCreateCategory);
router.patch('/categories/:id', adminUpdateCategory);
router.delete('/categories/:id', adminDeleteCategory);

router.get('/wedding-functions', adminListWeddingFunctions);
router.patch('/wedding-functions/:id', adminUpdateWeddingFunction);

router.get('/listings', adminListListings);
router.patch('/listings/:id/moderate', adminModerateListing);

router.patch('/reviews/:id/status', adminModerateReview);

router.get('/cms', adminGetCmsOverview);
router.post('/cms/banners', adminCreateBanner);
router.patch('/cms/banners/:id', adminUpdateBanner);
router.delete('/cms/banners/:id', adminDeleteBanner);
router.patch('/cms/sections/:sectionKey', adminUpdateSection);
router.post('/cms/collections', adminCreateCollection);
router.patch('/cms/collections/:id', adminUpdateCollection);
router.delete('/cms/collections/:id', adminDeleteCollection);
router.post('/cms/locations', adminCreateLocation);

router.patch('/users/:id/role', updateUserRole);
router.patch('/users/:id/status', updateUserAccountStatus);

router.get('/audit-logs', listAuditLogs);
router.get('/notifications', listNotificationLogs);
router.post('/notifications/retry', retryNotifications);

router.get('/site-content', getSiteContent);
router.patch('/site-content', updateSiteContent);

export default router;
