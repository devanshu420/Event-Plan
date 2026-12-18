import ApiError from '../utils/ApiError.js';
import Enquiry, { ENQUIRY_STATUSES } from '../models/Enquiry.js';
import Event from '../models/Event.js';
import EventFunction from '../models/EventFunction.js';
import User from '../models/User.js';
import { isValidEmail, isValidPhone, normalizePhone } from '../utils/sanitize.js';
import { calculateCustomEstimate } from '../services/quotationService.js';
import {
  createInAppNotification,
  dispatchEmailNotification,
} from '../services/notificationService.js';
import { recordAuditLog } from '../services/auditService.js';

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
      referenceVendorId: body.referenceVendorId || null,
      customBuilderConfig: body.customBuilderConfig || null,
      estimatedBudgetRange: String(body.estimatedBudgetRange || body.budget || 'To be confirmed').trim(),
      backendEstimatedTotal,
      missingEssentialsWarnings,
      additionalNotes: String(body.additionalNotes || '').slice(0, 3000),
      status: 'NEW',
    });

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
    }).catch(() => {});

    // Notify Admins in-app
    const admins = await User.find({ role: 'ADMIN' }).select('_id');
    for (const admin of admins) {
      createInAppNotification({
        userId: admin._id,
        eventType: 'NEW_ENQUIRY',
        subject: `New Enquiry ${referenceNumber}`,
        message: `${fullName} submitted an enquiry for ${eventType} in ${city} (${totalGuests} guests).`,
      }).catch(() => {});
    }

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
      }).catch(() => {});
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
      }).catch(() => {});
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
