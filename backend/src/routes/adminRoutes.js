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

router.patch('/users/:id/role', updateUserRole);
router.patch('/users/:id/status', updateUserAccountStatus);

router.get('/audit-logs', listAuditLogs);
router.get('/notifications', listNotificationLogs);
router.post('/notifications/retry', retryNotifications);

router.get('/site-content', getSiteContent);
router.patch('/site-content', updateSiteContent);

export default router;
