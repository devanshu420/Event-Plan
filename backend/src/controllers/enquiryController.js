import ApiError from '../utils/ApiError.js';
import Enquiry, { ENQUIRY_STATUSES } from '../models/Enquiry.js';
import Event from '../models/Event.js';
import EventFunction from '../models/EventFunction.js';
import User from '../models/User.js';
import Vendor from '../models/Vendor.js';
import { isValidEmail, isValidPhone, normalizePhone } from '../utils/sanitize.js';
import { calculateCustomEstimate } from '../services/quotationService.js';
import {
  createInAppNotification,
  dispatchEmailNotification,
} from '../services/notificationService.js';
import { recordAuditLog } from '../services/auditService.js';
import logger, { formatErrorDetails } from '../utils/logger.js';

/**
 * Controller: createEnquiry
 * Route: POST /api/enquiries
 * Method: POST
 * Description: Submits a customer celebration enquiry (optionally targeted at an approved vendor), computes server-side custom estimate, creates a linked INQUIRY event and primary function, and dispatches email/in-app notifications.
 * Access: Private (Authenticated)
 * Request Body: contactInfo (fullName, email, phone, preferredCallbackTime), eventType, city, location, preferredDates, guestBreakdown, selectedPackageId, selectedServices, vendorId, listingId, serviceId, customBuilderConfig, additionalNotes
 * URL Params: None
 * Query Params: None
 * Response: 201 with enquiry, linked event, and disclaimer message.
 */
export async function createEnquiry(req, res, next) {
  try {
    const body = req.body || {};
    const contact = body.contactInfo || {};
    const fullName = String(contact.fullName || body.fullName || req.user?.name || '').trim();
    const email = String(contact.email || body.email || req.user?.email || '').trim().toLowerCase();
    const phone = normalizePhone(String(contact.phone || body.phone || req.user?.phone || ''));
    const preferredCallbackTime = String(contact.preferredCallbackTime || 'Anytime (10 AM – 7 PM)').trim();

    if (fullName.length < 2) return next(new ApiError(400, 'Contact full name is required.'));
    if (!isValidEmail(email)) return next(new ApiError(400, 'A valid email address is required.'));
    if (!isValidPhone(phone)) return next(new ApiError(400, 'A valid mobile number is required.'));

    const eventType = String(body.eventType || 'Wedding').trim();
    const city = String(body.city || 'Indore').trim();
    const location = String(body.location || '').trim();
    const preferredDate = String(body.preferredDates?.preferredDate || body.preferredDate || '').trim();
    if (!preferredDate) {
      return next(new ApiError(400, 'Please choose a preferred event date.'));
    }

    const totalGuests = Math.max(1, Number(body.guestBreakdown?.total ?? body.guestCount) || 100);
    const numberOfFunctions = Math.max(
      1,
      Number(body.preferredDates?.numberOfFunctions ?? body.numberOfFunctions) || 1
    );
    const title = String(body.title || `${fullName}'s ${eventType}`).trim();

    let backendEstimatedTotal = 0;
    let missingEssentialsWarnings = [];
    if (body.customBuilderConfig) {
      const calc = calculateCustomEstimate({
        ...body.customBuilderConfig,
        guestCount: totalGuests,
        numberOfFunctions,
      });
      backendEstimatedTotal = calc.estimatedTotal;
      missingEssentialsWarnings = calc.missingEssentialsWarnings;
    }

    const refSuffix = `${Date.now().toString(36).toUpperCase()}-${Math.random()
      .toString(36)
      .slice(2, 6)
      .toUpperCase()}`;
    const referenceNumber = `UTS-ENQ-${refSuffix}`;

    const targetVendorId = body.vendorId || body.referenceVendorId || null;
    let targetVendor = null;
    if (targetVendorId) {
      targetVendor = await Vendor.findById(targetVendorId);
      if (
        !targetVendor ||
        targetVendor.approvalStatus !== 'APPROVED' ||
        targetVendor.operationalStatus !== 'ACTIVE'
      ) {
        return next(new ApiError(400, 'Quotes can only be requested from approved active vendors.'));
      }
    }

    const enquiry = await Enquiry.create({
      referenceNumber,
      customerId: req.user?.id || null,
      contactInfo: { fullName, phone, email, preferredCallbackTime },
      city,
      location,
      eventType,
      title,
      preferredDates: {
        preferredDate,
        alternativeDate: String(body.preferredDates?.alternativeDate || '').trim(),
        flexibleRange: String(body.preferredDates?.flexibleRange || '').trim(),
        numberOfFunctions,
        approximateTimings: String(body.preferredDates?.approximateTimings || 'Evening').trim(),
      },
      guestBreakdown: {
        total: totalGuests,
        adults: Number(body.guestBreakdown?.adults || totalGuests),
        children: Number(body.guestBreakdown?.children || 0),
        mealPreferences: Array.isArray(body.guestBreakdown?.mealPreferences)
          ? body.guestBreakdown.mealPreferences
          : ['Vegetarian'],
        accommodationNeeds: Boolean(body.guestBreakdown?.accommodationNeeds),
        accommodationRooms: Number(body.guestBreakdown?.accommodationRooms || 0),
        transportRequirements: Boolean(body.guestBreakdown?.transportRequirements),
      },
      selectedPackageId: body.selectedPackageId || null,
      selectedServices: Array.isArray(body.selectedServices) ? body.selectedServices : [],
      referenceVendorId: targetVendor ? targetVendor._id : null,
      vendorId: targetVendor ? targetVendor._id : null,
      listingId: body.listingId || null,
      serviceId: body.serviceId || null,
      weddingFunctionId: body.weddingFunctionId || null,
      customBuilderConfig: body.customBuilderConfig || null,
      estimatedBudgetRange: String(body.estimatedBudgetRange || body.budget || 'To be confirmed').trim(),
      backendEstimatedTotal,
      missingEssentialsWarnings,
      additionalNotes: String(body.additionalNotes || '').slice(0, 3000),
      status: 'NEW',
    });

    if (targetVendor) {
      Vendor.updateOne({ _id: targetVendor._id }, { $inc: { enquiriesCount: 1 } }).catch((err) => {
        logger.warn('ENQUIRY', 'Failed to increment vendor enquiriesCount', formatErrorDetails(err, { vendorId: String(targetVendor._id), requestId: req.requestId }));
      });
      createInAppNotification({
        userId: targetVendor.userId,
        eventType: 'NEW_VENDOR_ENQUIRY',
        subject: `New Quote Request ${referenceNumber}`,
        message: `${fullName} requested a quote for ${eventType} in ${city} on ${preferredDate}.`,
        metadata: { link: '/vendor/dashboard', enquiryId: String(enquiry._id) },
      }).catch((err) => {
        logger.warn('NOTIFICATION', 'Failed to notify vendor of new enquiry', formatErrorDetails(err, { requestId: req.requestId }));
      });
    }

    // If customer is logged in, create a tracked parent Event (status: INQUIRY — NOT confirmed)
    let linkedEvent = null;
    if (req.user?.id) {
      const parsedDate = new Date(preferredDate);
      const startDate = Number.isNaN(parsedDate.getTime()) ? new Date() : parsedDate;
      linkedEvent = await Event.create({
        eventCode: `UTS-EVT-${refSuffix}`,
        customerId: req.user.id,
        enquiryId: enquiry._id,
        eventName: title,
        eventType: [
          'Wedding',
          'Engagement',
          'Birthday',
          'Anniversary',
          'Reception',
          'Baby Shower',
          'Corporate Event',
          'Private Party',
          'Other Celebrations',
        ].includes(eventType)
          ? eventType
          : 'Other Celebrations',
        city,
        location,
        preferredDates: { startDate },
        budget: enquiry.estimatedBudgetRange,
        guestCount: totalGuests,
        numberOfFunctions,
        selectedServices: enquiry.selectedServices,
        selectedPackageId: enquiry.selectedPackageId,
        bookingStatus: 'INQUIRY',
        paymentStatus: 'UNPAID',
        statusHistory: [
          {
            status: 'INQUIRY',
            changedBy: req.user.id,
            reason: 'Customer enquiry submitted',
          },
        ],
        checklist: [
          { title: 'Enquiry received & planning consultation scheduled', category: 'Discovery', owner: 'Planning Team', done: true },
          { title: 'Venue & vendor availability verification', category: 'Coordination', owner: 'Planning Team', done: false },
          { title: 'Quotation review & approval', category: 'Quotation', owner: 'Customer', done: false },
        ],
      });

      const defaultFnType = eventType === 'Wedding' ? 'Wedding' : ['Engagement', 'Birthday', 'Reception'].includes(eventType) ? eventType : 'Other';
      await EventFunction.create({
        eventId: linkedEvent._id,
        functionType: defaultFnType,
        title: `${title} — Primary Function`,
        date: /^\d{4}-\d{2}-\d{2}$/.test(preferredDate)
          ? preferredDate
          : startDate.toISOString().slice(0, 10),
        guestCount: totalGuests,
        services: enquiry.selectedServices,
      });

      enquiry.eventId = linkedEvent._id;
      await enquiry.save();
    }

    dispatchEmailNotification({
      userId: req.user?.id || null,
      to: email,
      eventType: 'ENQUIRY_CONFIRMATION',
      templateType: 'ENQUIRY_CONFIRMATION',
      data: {
        name: fullName,
        referenceNumber,
        eventTitle: title,
        eventType,
        city,
        preferredDate,
      },
      requestId: req.requestId,
    }).catch((err) => {
      logger.warn('EMAIL', 'Failed to send enquiry confirmation email', formatErrorDetails(err, { referenceNumber, requestId: req.requestId }));
    });

    // Notify Admins in-app
    const admins = await User.find({ role: 'ADMIN' }).select('_id');
    for (const admin of admins) {
      createInAppNotification({
        userId: admin._id,
        eventType: 'NEW_ENQUIRY',
        subject: `New Enquiry ${referenceNumber}`,
        message: `${fullName} submitted an enquiry for ${eventType} in ${city} (${totalGuests} guests).`,
      }).catch((err) => {
        logger.warn('NOTIFICATION', 'Failed to notify admin of new enquiry', formatErrorDetails(err, { referenceNumber, requestId: req.requestId }));
      });
    }

    logger.info('ENQUIRY', 'Enquiry created successfully', {
      enquiryId: String(enquiry._id),
      referenceNumber,
      eventType,
      city,
      requestId: req.requestId,
    });

    await recordAuditLog({
      req,
      actorId: req.user?.id || null,
      actorRole: req.user?.role || 'GUEST',
      action: 'ENQUIRY_CREATED',
      targetType: 'Enquiry',
      targetId: enquiry._id,
      details: { referenceNumber, eventType, city },
    });

    return res.status(201).json({
      success: true,
      message:
        'Enquiry submitted. Submitting an enquiry does not confirm a booking — final confirmation depends on availability checks, quotation approval, agreed terms, and required payments.',
      enquiry,
      event: linkedEvent,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: listEnquiries
 * Route: GET /api/enquiries
 * Method: GET
 * Description: Lists enquiries owned by the requester, or all enquiries (optionally filtered by status) for ADMIN/EVENT_MANAGER.
 * Access: Private (Authenticated)
 * Request Body: None
 * URL Params: None
 * Query Params: status (optional, staff only)
 * Response: 200 with enquiries array.
 */
export async function listEnquiries(req, res, next) {
  try {
    const filter = {};
    if (!['ADMIN', 'EVENT_MANAGER'].includes(req.user.role)) {
      filter.customerId = req.user.id;
    } else if (req.query.status) {
      filter.status = String(req.query.status).toUpperCase();
    }

    const enquiries = await Enquiry.find(filter)
      .populate('selectedPackageId', 'name tier illustrativePriceBand')
      .populate('assignedVendorIds', 'businessName vendorType city')
      .sort({ createdAt: -1 });

    return res.status(200).json({ success: true, enquiries });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: getEnquiryById
 * Route: GET /api/enquiries/:id
 * Method: GET
 * Description: Fetches a single enquiry if the requester is the owning customer or ADMIN/EVENT_MANAGER.
 * Access: Private (Owner, Admin, or Event Manager)
 * Request Body: None
 * URL Params: id
 * Query Params: None
 * Response: 200 with enquiry object (403/404 otherwise).
 */
export async function getEnquiryById(req, res, next) {
  try {
    const enquiry = await Enquiry.findById(req.params.id)
      .populate('selectedPackageId')
      .populate('assignedVendorIds', 'businessName vendorType city');

    if (!enquiry) return next(new ApiError(404, 'Enquiry not found.'));

    const isOwner = enquiry.customerId && String(enquiry.customerId) === String(req.user.id);
    const isStaff = ['ADMIN', 'EVENT_MANAGER'].includes(req.user.role);
    if (!isOwner && !isStaff) {
      return next(new ApiError(403, 'You do not have permission to view this enquiry.'));
    }

    return res.status(200).json({ success: true, enquiry });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: updateEnquiryStatus
 * Route: PATCH /api/enquiries/:id/status
 * Method: PATCH
 * Description: Updates enquiry status, assigned vendors, and follow-up notes, and notifies the customer.
 * Access: Admin, Event Manager
 * Request Body: status, followUpNote, nextFollowUpAt, assignedVendorIds (all optional)
 * URL Params: id
 * Query Params: None
 * Response: 200 with updated enquiry object.
 */
export async function updateEnquiryStatus(req, res, next) {
  try {
    const { status, followUpNote, nextFollowUpAt, assignedVendorIds } = req.body || {};
    const enquiry = await Enquiry.findById(req.params.id);
    if (!enquiry) return next(new ApiError(404, 'Enquiry not found.'));

    if (status) {
      if (!ENQUIRY_STATUSES.includes(status)) {
        return next(new ApiError(400, 'Invalid enquiry status.'));
      }
      enquiry.status = status;
    }

    if (Array.isArray(assignedVendorIds)) {
      enquiry.assignedVendorIds = assignedVendorIds;
    }

    if (followUpNote && String(followUpNote).trim()) {
      enquiry.followUps.push({
        note: String(followUpNote).trim(),
        byUserId: req.user.id,
        nextFollowUpAt: nextFollowUpAt ? new Date(nextFollowUpAt) : null,
      });
    }

    await enquiry.save();

    if (status && enquiry.customerId) {
      createInAppNotification({
        userId: enquiry.customerId,
        eventType: 'ENQUIRY_STATUS_CHANGED',
        subject: `Enquiry ${enquiry.referenceNumber} Updated`,
        message: `Your ${enquiry.eventType} enquiry status is now ${status.replace(/_/g, ' ')}.`,
        metadata: { link: '/my-events', enquiryId: String(enquiry._id) },
      }).catch((err) => {
        logger.warn('NOTIFICATION', 'Failed to send enquiry status in-app notification', formatErrorDetails(err, { requestId: req.requestId }));
      });
    }

    if (enquiry.contactInfo?.email && status) {
      dispatchEmailNotification({
        userId: enquiry.customerId || null,
        to: enquiry.contactInfo.email,
        eventType: 'ENQUIRY_STATUS_CHANGED',
        templateType: 'DEFAULT',
        data: {
          name: enquiry.contactInfo.fullName,
          subject: `Enquiry ${enquiry.referenceNumber} Status Update`,
          title: 'Enquiry Progress Update',
          message: `Your enquiry (${enquiry.referenceNumber}) status has been updated to ${status.replace(/_/g, ' ')}.`,
        },
        requestId: req.requestId,
      }).catch((err) => {
        logger.warn('EMAIL', 'Failed to send enquiry status update email', formatErrorDetails(err, { requestId: req.requestId }));
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Enquiry updated.',
      enquiry,
    });
  } catch (error) {
    return next(error);
  }
}
