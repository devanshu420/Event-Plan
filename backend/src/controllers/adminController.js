import ApiError from '../utils/ApiError.js';
import User, { ACCOUNT_STATUSES, USER_ROLES } from '../models/User.js';
import Vendor, {
  VENDOR_APPROVAL_STATUSES,
  VENDOR_OPERATIONAL_STATUSES,
} from '../models/Vendor.js';
import VendorCategory from '../models/VendorCategory.js';
import Enquiry from '../models/Enquiry.js';
import Event from '../models/Event.js';
import Quotation from '../models/Quotation.js';
import Payment from '../models/Payment.js';
import Expense from '../models/Expense.js';
import Notification from '../models/Notification.js';
import AuditLog from '../models/AuditLog.js';
import SiteContent from '../models/SiteContent.js';
import {
  createInAppNotification,
  dispatchEmailNotification,
} from '../services/notificationService.js';
import { recordAuditLog } from '../services/auditService.js';
import { retryFailedEmailNotifications } from '../jobs/notificationRetryJob.js';

export async function getAdminOverview(_req, res, next) {
  try {
    const [
      users,
      vendors,
      enquiries,
      events,
      quotations,
      payments,
      expenses,
      categories,
      auditLogs,
    ] = await Promise.all([
      User.find().sort({ createdAt: -1 }).limit(200),
      Vendor.find().populate('userId', 'name email phone isEmailVerified isMobileVerified').sort({ createdAt: -1 }),
      Enquiry.find().sort({ createdAt: -1 }).limit(200),
      Event.find()
        .populate('customerId', 'name email phone')
        .populate('assignedManagerId', 'name email phone')
        .sort({ createdAt: -1 })
        .limit(200),
      Quotation.find().sort({ createdAt: -1 }).limit(100),
      Payment.find().sort({ createdAt: -1 }).limit(200),
      Expense.find().sort({ createdAt: -1 }).limit(200),
      VendorCategory.find().sort({ displayOrder: 1, name: 1 }),
      AuditLog.find().sort({ createdAt: -1 }).limit(100),
    ]);

    const totalCustomerRevenue = payments
      .filter((p) => p.status === 'PAID' || p.status === 'PARTIAL')
      .reduce((sum, p) => sum + Number(p.paidAmount || 0), 0);

    const totalRefunds = payments.reduce((sum, p) => sum + Number(p.refundAmount || 0), 0);
    const totalOutstanding = payments
      .filter((p) => p.status === 'PENDING' || p.status === 'PARTIAL')
      .reduce((sum, p) => sum + Math.max(0, Number(p.amount || 0) - Number(p.paidAmount || 0)), 0);

    const directCostTotal = expenses.reduce((sum, ex) => sum + Number(ex.amount || 0), 0);
    const netCollectedRevenue = Math.max(0, totalCustomerRevenue - totalRefunds);
    const grossContribution = netCollectedRevenue - directCostTotal;

    return res.status(200).json({
      success: true,
      summary: {
        totalUsers: users.length,
        totalCustomers: users.filter((u) => u.role === 'CUSTOMER').length,
        totalVendors: vendors.length,
        pendingVendors: vendors.filter((v) =>
          ['PENDING_APPROVAL', 'UNDER_REVIEW'].includes(v.approvalStatus)
        ).length,
        approvedVendors: vendors.filter(
          (v) => v.approvalStatus === 'APPROVED' && v.operationalStatus === 'ACTIVE'
        ).length,
        totalEnquiries: enquiries.length,
        newEnquiries: enquiries.filter((e) => e.status === 'NEW').length,
        totalEvents: events.length,
        confirmedEvents: events.filter((e) =>
          ['CONFIRMED', 'IN_PROGRESS', 'COMPLETED'].includes(e.bookingStatus)
        ).length,
        finance: {
          collectedRevenue: netCollectedRevenue,
          outstandingReceivables: totalOutstanding,
          totalRefunds,
          directCost: directCostTotal,
          grossContribution,
          note: 'Gross contribution reflects collected customer revenue minus recorded direct event costs (excludes unallocated overhead).',
        },
      },
      users,
      vendors,
      enquiries,
      events,
      quotations,
      payments,
      expenses,
      categories,
      auditLogs,
    });
  } catch (error) {
    return next(error);
  }
}

export async function listAdminVendors(req, res, next) {
  try {
    const { approvalStatus, operationalStatus, vendorType } = req.query;
    const filter = {};
    if (approvalStatus && VENDOR_APPROVAL_STATUSES.includes(approvalStatus)) {
      filter.approvalStatus = approvalStatus;
    }
    if (operationalStatus && VENDOR_OPERATIONAL_STATUSES.includes(operationalStatus)) {
      filter.operationalStatus = operationalStatus;
    }
    if (vendorType) {
      filter.vendorType = vendorType;
    }
    const vendors = await Vendor.find(filter)
      .populate('userId', 'name email phone isEmailVerified isMobileVerified accountStatus')
      .sort({ createdAt: -1 });
    return res.status(200).json({ success: true, vendors });
  } catch (error) {
    return next(error);
  }
}

export async function listPendingVendors(_req, res, next) {
  try {
    const vendors = await Vendor.find({
      approvalStatus: { $in: ['PENDING_APPROVAL', 'UNDER_REVIEW'] },
    })
      .populate('userId', 'name email phone isEmailVerified isMobileVerified')
      .sort({ createdAt: 1 });
    return res.status(200).json({ success: true, vendors });
  } catch (error) {
    return next(error);
  }
}

export async function getAdminVendorById(req, res, next) {
  try {
    const vendor = await Vendor.findById(req.params.id).populate(
      'userId',
      'name email phone isEmailVerified isMobileVerified accountStatus'
    );
    if (!vendor) {
      return next(new ApiError(404, 'Vendor not found.'));
    }
    return res.status(200).json({ success: true, vendor });
  } catch (error) {
    return next(error);
  }
}

async function notifyVendorStatus(vendor, statusLabel, reason = '') {
  const user = await User.findById(vendor.userId);
  if (!user) return;
  if (user.email) {
    await dispatchEmailNotification({
      userId: user._id,
      to: user.email,
      eventType: 'VENDOR_STATUS_UPDATE',
      templateType: 'VENDOR_STATUS_UPDATE',
      data: {
        name: user.name,
        businessName: vendor.businessName,
        status: statusLabel,
        reason,
      },
    }).catch(() => {});
  }
  await createInAppNotification({
    userId: user._id,
    eventType: 'VENDOR_STATUS_UPDATE',
    subject: `Vendor status: ${statusLabel}`,
    message: `${vendor.businessName} is now ${statusLabel}.${reason ? ` ${reason}` : ''}`,
  });
}

export async function approveVendor(req, res, next) {
  try {
    const vendor = await Vendor.findById(req.params.id);
    if (!vendor) return next(new ApiError(404, 'Vendor not found.'));

    vendor.approvalStatus = 'APPROVED';
    vendor.operationalStatus = 'ACTIVE';
    vendor.isVerified = true;
    vendor.approvedBy = req.user.id;
    vendor.approvedAt = new Date();
    vendor.rejectionReason = '';
    if (req.body?.adminNotes !== undefined) {
      vendor.adminNotes = String(req.body.adminNotes).slice(0, 2000);
    }
    await vendor.save();

    await notifyVendorStatus(vendor, 'APPROVED & ACTIVE', vendor.adminNotes);
    await recordAuditLog({
      req,
      action: 'VENDOR_APPROVED',
      targetType: 'Vendor',
      targetId: vendor._id,
      details: { businessName: vendor.businessName },
    });

    return res.status(200).json({
      success: true,
      message: `${vendor.businessName} approved and activated in public listings.`,
      vendor,
    });
  } catch (error) {
    return next(error);
  }
}

export async function rejectVendor(req, res, next) {
  try {
    const { rejectionReason = 'Application did not meet onboarding requirements.' } = req.body || {};
    const vendor = await Vendor.findById(req.params.id);
    if (!vendor) return next(new ApiError(404, 'Vendor not found.'));

    vendor.approvalStatus = 'REJECTED';
    vendor.isVerified = false;
    vendor.rejectionReason = String(rejectionReason).slice(0, 1000);
    await vendor.save();

    await notifyVendorStatus(vendor, 'REJECTED', vendor.rejectionReason);
    await recordAuditLog({
      req,
      action: 'VENDOR_REJECTED',
      targetType: 'Vendor',
      targetId: vendor._id,
      details: { reason: vendor.rejectionReason },
    });

    return res.status(200).json({
      success: true,
      message: `${vendor.businessName} marked as rejected.`,
      vendor,
    });
  } catch (error) {
    return next(error);
  }
}

export async function markVendorUnderReview(req, res, next) {
  try {
    const vendor = await Vendor.findById(req.params.id);
    if (!vendor) return next(new ApiError(404, 'Vendor not found.'));
    vendor.approvalStatus = 'UNDER_REVIEW';
    if (req.body?.adminNotes) vendor.adminNotes = String(req.body.adminNotes).slice(0, 2000);
    await vendor.save();
    return res.status(200).json({ success: true, message: 'Vendor marked under review.', vendor });
  } catch (error) {
    return next(error);
  }
}

export async function suspendVendor(req, res, next) {
  try {
    const vendor = await Vendor.findById(req.params.id);
    if (!vendor) return next(new ApiError(404, 'Vendor not found.'));
    vendor.operationalStatus = 'SUSPENDED';
    vendor.suspendedAt = new Date();
    if (req.body?.reason) vendor.adminNotes = String(req.body.reason).slice(0, 2000);
    await vendor.save();

    await notifyVendorStatus(vendor, 'SUSPENDED', req.body?.reason || '');
    await recordAuditLog({
      req,
      action: 'VENDOR_SUSPENDED',
      targetType: 'Vendor',
      targetId: vendor._id,
    });

    return res.status(200).json({
      success: true,
      message: `${vendor.businessName} suspended from public listings.`,
      vendor,
    });
  } catch (error) {
    return next(error);
  }
}

export async function activateVendor(req, res, next) {
  try {
    const vendor = await Vendor.findById(req.params.id);
    if (!vendor) return next(new ApiError(404, 'Vendor not found.'));
    if (vendor.approvalStatus !== 'APPROVED') {
      return next(new ApiError(400, 'Approve the vendor before activating operations.'));
    }
    vendor.operationalStatus = 'ACTIVE';
    vendor.suspendedAt = null;
    await vendor.save();

    await notifyVendorStatus(vendor, 'ACTIVE');
    await recordAuditLog({
      req,
      action: 'VENDOR_ACTIVATED',
      targetType: 'Vendor',
      targetId: vendor._id,
    });

    return res.status(200).json({
      success: true,
      message: `${vendor.businessName} reactivated.`,
      vendor,
    });
  } catch (error) {
    return next(error);
  }
}

export async function adminUpdateVendor(req, res, next) {
  try {
    const vendor = await Vendor.findById(req.params.id);
    if (!vendor) return next(new ApiError(404, 'Vendor not found.'));

    const { vendorType, additionalCategories, adminNotes, isPriceVerified } = req.body || {};
    if (vendorType) vendor.vendorType = String(vendorType).trim();
    if (Array.isArray(additionalCategories)) vendor.additionalCategories = additionalCategories;
    if (adminNotes !== undefined) vendor.adminNotes = String(adminNotes).slice(0, 2000);
    if (isPriceVerified !== undefined) {
      vendor.pricing.isPriceVerified = Boolean(isPriceVerified);
    }
    await vendor.save();

    return res.status(200).json({ success: true, message: 'Vendor updated.', vendor });
  } catch (error) {
    return next(error);
  }
}

export async function updateUserRole(req, res, next) {
  try {
    const { id } = req.params;
    const { role } = req.body || {};
    const upperRole = String(role || '').toUpperCase();
    if (!USER_ROLES.includes(upperRole)) {
      return next(new ApiError(400, 'Invalid role specified.'));
    }

    const target = await User.findById(id);
    if (!target) return next(new ApiError(404, 'User not found.'));

    if (target.role === 'ADMIN' && upperRole !== 'ADMIN') {
      const adminCount = await User.countDocuments({ role: 'ADMIN' });
      if (adminCount <= 1) {
        return next(new ApiError(400, 'Cannot remove the last remaining administrator.'));
      }
    }

    target.role = upperRole;
    await target.save();

    await recordAuditLog({
      req,
      action: 'USER_ROLE_UPDATED',
      targetType: 'User',
      targetId: target._id,
      details: { newRole: upperRole },
    });

    return res.status(200).json({
      success: true,
      message: `Updated ${target.name}'s role to ${upperRole}.`,
      user: target.toJSON(),
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateUserAccountStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { accountStatus } = req.body || {};
    if (!ACCOUNT_STATUSES.includes(accountStatus)) {
      return next(new ApiError(400, 'Invalid account status.'));
    }

    const target = await User.findById(id);
    if (!target) return next(new ApiError(404, 'User not found.'));
    if (String(target._id) === String(req.user.id) && accountStatus !== 'ACTIVE') {
      return next(new ApiError(400, 'You cannot suspend your own administrator account.'));
    }

    target.accountStatus = accountStatus;
    target.isActive = accountStatus === 'ACTIVE';
    await target.save();

    return res.status(200).json({
      success: true,
      message: `User account marked ${accountStatus}.`,
      user: target.toJSON(),
    });
  } catch (error) {
    return next(error);
  }
}

export async function listAuditLogs(_req, res, next) {
  try {
    const logs = await AuditLog.find()
      .populate('actorId', 'name email role')
      .sort({ createdAt: -1 })
      .limit(150);
    return res.status(200).json({ success: true, logs });
  } catch (error) {
    return next(error);
  }
}

export async function listNotificationLogs(_req, res, next) {
  try {
    const notifications = await Notification.find().sort({ createdAt: -1 }).limit(150);
    return res.status(200).json({ success: true, notifications });
  } catch (error) {
    return next(error);
  }
}

export async function retryNotifications(_req, res, next) {
  try {
    const summary = await retryFailedEmailNotifications();
    return res.status(200).json({ success: true, ...summary });
  } catch (error) {
    return next(error);
  }
}

export async function getSiteContent(_req, res, next) {
  try {
    const content = await SiteContent.findOne({ key: 'main' });
    return res.status(200).json({ success: true, content });
  } catch (error) {
    return next(error);
  }
}

export async function updateSiteContent(req, res, next) {
  try {
    const { heroHeadline, heroSubheading, announcementBanner, featuredCities, testimonials } =
      req.body || {};

    const updates = { updatedBy: req.user.id };
    if (heroHeadline !== undefined) updates.heroHeadline = String(heroHeadline).trim();
    if (heroSubheading !== undefined) updates.heroSubheading = String(heroSubheading).trim();
    if (announcementBanner !== undefined) updates.announcementBanner = String(announcementBanner).trim();
    if (Array.isArray(featuredCities)) updates.featuredCities = featuredCities;
    if (Array.isArray(testimonials)) updates.testimonials = testimonials;

    const content = await SiteContent.findOneAndUpdate(
      { key: 'main' },
      { $set: updates },
      { upsert: true, new: true }
    );

    return res.status(200).json({ success: true, message: 'Site content updated.', content });
  } catch (error) {
    return next(error);
  }
}
