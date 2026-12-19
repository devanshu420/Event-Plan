import ApiError from '../utils/ApiError.js';
import Event, { BOOKING_STATUSES } from '../models/Event.js';
import EventFunction from '../models/EventFunction.js';
import Quotation from '../models/Quotation.js';
import Payment, { PAYMENT_STATUSES } from '../models/Payment.js';
import Expense from '../models/Expense.js';
import User from '../models/User.js';
import Vendor from '../models/Vendor.js';
import ResourceReservation from '../models/ResourceReservation.js';
import {
  releaseEventReservations,
  reserveResourceAtomic,
} from '../services/reservationService.js';
import {
  createInAppNotification,
  dispatchEmailNotification,
} from '../services/notificationService.js';
import { recordAuditLog } from '../services/auditService.js';
import { isSafeMediaUrl } from '../utils/sanitize.js';
import logger, { formatErrorDetails } from '../utils/logger.js';
import { assertValidObjectId, parseFiniteNumber, parseValidDate } from '../utils/validation.js';

function computeEventFinance(payments = [], expenses = []) {
  const customerPaid = payments
    .filter((p) => ['PAID', 'PARTIAL'].includes(p.status))
    .reduce((sum, p) => sum + Number(p.paidAmount || 0), 0);
  const refunds = payments.reduce((sum, p) => sum + Number(p.refundAmount || 0), 0);
  const outstanding = payments
    .filter((p) => ['PENDING', 'PARTIAL'].includes(p.status))
    .reduce((sum, p) => sum + Math.max(0, Number(p.amount || 0) - Number(p.paidAmount || 0)), 0);

  const directCost = expenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);
  const revenue = Math.max(0, customerPaid - refunds);
  const grossContribution = revenue - directCost;

  return {
    revenue,
    outstanding,
    refunds,
    directCost,
    grossContribution,
  };
}

/**
 * Controller: createEvent
 * Route: POST /api/events
 * Method: POST
 * Description: Creates a new customer event in INQUIRY booking status (never self-confirmed).
 * Access: Private (Authenticated)
 * Request Body: eventName, startDate, eventType, city, location, endDate, budget, guestCount, numberOfFunctions, selectedServices, notes
 * URL Params: None
 * Query Params: None
 * Response: 201 with created event object.
 */
export async function createEvent(req, res, next) {
  try {
    const {
      eventName,
      eventType = 'Wedding',
      city = 'Indore',
      location = '',
      startDate,
      endDate = null,
      budget = 'To be confirmed',
      guestCount = 100,
      numberOfFunctions = 1,
      selectedServices = [],
      notes = '',
    } = req.body || {};

    if (!eventName || String(eventName).trim().length < 2) {
      return next(new ApiError(400, 'Event name is required.'));
    }
    if (!startDate) {
      return next(new ApiError(400, 'Event start date is required.'));
    }

    const parsedStartDate = parseValidDate(startDate, 'startDate');
    const parsedEndDate = endDate ? parseValidDate(endDate, 'endDate') : null;
    if (parsedEndDate && parsedEndDate.getTime() < parsedStartDate.getTime()) {
      return next(new ApiError(400, 'Event end date cannot be earlier than start date.'));
    }

    const eventCode = `UTS-EVT-${Date.now().toString(36).toUpperCase()}`;
    const event = await Event.create({
      eventCode,
      customerId: req.user.id,
      eventName: String(eventName).trim(),
      eventType,
      city: String(city).trim(),
      location: String(location).trim(),
      preferredDates: {
        startDate: parsedStartDate,
        endDate: parsedEndDate,
      },
      budget: String(budget).trim(),
      guestCount: Math.max(1, Number(guestCount) || 100),
      numberOfFunctions: Math.max(1, Number(numberOfFunctions) || 1),
      selectedServices: Array.isArray(selectedServices) ? selectedServices : [],
      // Security: always starts in INQUIRY; customer cannot self-confirm
      bookingStatus: 'INQUIRY',
      paymentStatus: 'UNPAID',
      statusHistory: [
        {
          status: 'INQUIRY',
          changedBy: req.user.id,
          reason: 'Event created by customer',
        },
      ],
      notes: String(notes).slice(0, 3000),
    });

    logger.info('BOOKING', 'Event created in INQUIRY status', {
      eventId: String(event._id),
      eventCode: event.eventCode,
      userId: req.user.id,
      requestId: req.requestId,
    });

    return res.status(201).json({
      success: true,
      message: 'Event created in Inquiry stage. Confirmation happens after quotation approval and availability checks.',
      event,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: listEvents
 * Route: GET /api/events
 * Method: GET
 * Description: Lists events scoped by role (CUSTOMER owns, EVENT_MANAGER assigned, VENDOR assigned, ADMIN all).
 * Access: Private (Authenticated)
 * Request Body: None
 * URL Params: None
 * Query Params: None
 * Response: 200 with events array.
 */
export async function listEvents(req, res, next) {
  try {
    const filter = {};
    if (req.user.role === 'CUSTOMER') {
      filter.customerId = req.user.id;
    } else if (req.user.role === 'EVENT_MANAGER') {
      filter.assignedManagerId = req.user.id;
    } else if (req.user.role === 'VENDOR') {
      const vendor = await Vendor.findOne({ userId: req.user.id });
      if (!vendor) return res.status(200).json({ success: true, events: [] });
      filter['assignedVendors.vendorId'] = vendor._id;
    }

    const events = await Event.find(filter)
      .populate('customerId', 'name email phone')
      .populate('assignedManagerId', 'name email phone')
      .populate('activeQuotationId', 'quotationNumber status currentVersion')
      .sort({ createdAt: -1 });

    return res.status(200).json({ success: true, events });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: getEventById
 * Route: GET /api/events/:id
 * Method: GET
 * Description: Fetches detailed event data including functions, quotations, payments, reservations, and (for staff) expenses and financeSummary.
 * Access: Private (Customer Owner, Assigned Vendor, Admin, or Event Manager)
 * Request Body: None
 * URL Params: id
 * Query Params: None
 * Response: 200 with event detail payload (403/404 otherwise).
 */
export async function getEventById(req, res, next) {
  try {
    assertValidObjectId(req.params.id, 'event ID');
    const event = await Event.findById(req.params.id)
      .populate('customerId', 'name email phone')
      .populate('assignedManagerId', 'name email phone')
      .populate('assignedVendors.vendorId', 'businessName vendorType city slug isVerified')
      .populate('selectedPackageId', 'name tier illustrativePriceBand');

    if (!event) return next(new ApiError(404, 'Event not found.'));

    const isCustomerOwner = String(event.customerId?._id || event.customerId) === String(req.user.id);
    const isStaff = ['ADMIN', 'EVENT_MANAGER'].includes(req.user.role);
    let isAssignedVendor = false;
    if (req.user.role === 'VENDOR') {
      const vendor = await Vendor.findOne({ userId: req.user.id });
      if (vendor) {
        isAssignedVendor = event.assignedVendors.some(
          (v) => String(v.vendorId?._id || v.vendorId) === String(vendor._id)
        );
      }
    }

    if (!isCustomerOwner && !isStaff && !isAssignedVendor) {
      return next(new ApiError(403, 'You are not authorized to view this event.'));
    }

    const [functions, quotations, payments, expenses, reservations] = await Promise.all([
      EventFunction.find({ eventId: event._id })
        .populate('venueId', 'name location city capacityMax venueType')
        .populate('menuId', 'name cuisineType dishCount')
        .populate('assignedVendors.vendorId', 'businessName vendorType city slug')
        .sort({ date: 1 }),
      Quotation.find({ eventId: event._id }).sort({ createdAt: -1 }),
      Payment.find({ eventId: event._id }).sort({ createdAt: 1 }),
      isStaff ? Expense.find({ eventId: event._id }).sort({ incurredDate: -1 }) : Promise.resolve([]),
      ResourceReservation.find({ eventId: event._id, status: { $in: ['HELD', 'CONFIRMED'] } }),
    ]);

    return res.status(200).json({
      success: true,
      event,
      functions,
      quotations,
      payments,
      expenses: isStaff ? expenses : undefined,
      financeSummary: isStaff ? computeEventFinance(payments, expenses) : undefined,
      reservations,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: updateEvent
 * Route: PATCH /api/events/:id
 * Method: PATCH
 * Description: Updates event checklist, notes, cover image, gallery, and (for staff) manager, vendors, or non-CONFIRMED booking status.
 * Access: Private (Customer Owner, Admin, or Event Manager)
 * Request Body: checklist, notes, coverImage, coverImageFileId, gallery; staff only: assignedManagerId, assignedVendors, bookingStatus, reason
 * URL Params: id
 * Query Params: None
 * Response: 200 with updated event object.
 */
export async function updateEvent(req, res, next) {
  try {
    assertValidObjectId(req.params.id, 'event ID');
    const event = await Event.findById(req.params.id);
    if (!event) return next(new ApiError(404, 'Event not found.'));

    const isCustomerOwner = String(event.customerId) === String(req.user.id);
    const isStaff = ['ADMIN', 'EVENT_MANAGER'].includes(req.user.role);
    if (!isCustomerOwner && !isStaff) {
      return next(new ApiError(403, 'Not authorized to update this event.'));
    }

    const {
      checklist,
      notes,
      coverImage,
      coverImageFileId,
      gallery,
      assignedManagerId,
      bookingStatus,
      assignedVendors,
    } = req.body || {};

    if (Array.isArray(checklist)) {
      event.checklist = checklist;
    }
    if (notes !== undefined) {
      event.notes = String(notes).slice(0, 3000);
    }
    if (coverImage !== undefined && isSafeMediaUrl(coverImage)) {
      event.coverImage = String(coverImage || '').trim();
      event.coverImageFileId = coverImage ? String(coverImageFileId || '').trim() : '';
    }
    if (Array.isArray(gallery)) {
      event.gallery = gallery
        .filter((g) => g && isSafeMediaUrl(g.url))
        .slice(0, 40)
        .map((g) => ({
          url: String(g.url).trim(),
          fileId: String(g.fileId || '').trim(),
          title: String(g.title || '').trim().slice(0, 120),
          uploadedAt: g.uploadedAt || new Date(),
        }));
    }

    if (isStaff) {
      if (assignedManagerId !== undefined) {
        event.assignedManagerId = assignedManagerId || null;
      }
      if (Array.isArray(assignedVendors)) {
        event.assignedVendors = assignedVendors;
      }
      if (bookingStatus) {
        if (!BOOKING_STATUSES.includes(bookingStatus)) {
          return next(new ApiError(400, 'Invalid booking status.'));
        }
        if (bookingStatus === 'CONFIRMED') {
          return next(
            new ApiError(400, 'Use the /confirm endpoint so availability & reservation locks are verified.')
          );
        }
        if (bookingStatus === 'CANCELLED') {
          await releaseEventReservations(event._id);
        }
        event.bookingStatus = bookingStatus;
        event.statusHistory.push({
          status: bookingStatus,
          changedBy: req.user.id,
          reason: String(req.body?.reason || 'Status updated by staff'),
        });
      }
    }

    await event.save();
    return res.status(200).json({ success: true, message: 'Event updated.', event });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: confirmEventBooking
 * Route: POST /api/events/:id/confirm
 * Method: POST
 * Description: Confirms an event booking after verifying an approved quotation, reserves venues/vendors atomically, generates default payment milestones if missing, and notifies the customer.
 * Access: Admin, Event Manager
 * Request Body: None
 * URL Params: id
 * Query Params: None
 * Response: 200 with confirmed event object.
 */
export async function confirmEventBooking(req, res, next) {
  try {
    assertValidObjectId(req.params.id, 'event ID');
    const event = await Event.findById(req.params.id);
    if (!event) return next(new ApiError(404, 'Event not found.'));

    const wasAlreadyConfirmed = event.bookingStatus === 'CONFIRMED';

    const approvedQuote = await Quotation.findOne({
      eventId: event._id,
      status: 'APPROVED',
    });
    if (!approvedQuote) {
      return next(
        new ApiError(
          400,
          'Cannot confirm booking without a customer-approved quotation.'
        )
      );
    }

    const functions = await EventFunction.find({ eventId: event._id });
    // Concurrency-safe availability check & reservation for all venues & vendors across functions
    try {
      for (const fn of functions) {
        if (fn.venueId) {
          await reserveResourceAtomic({
            resourceType: 'VENUE',
            resourceId: fn.venueId,
            date: fn.date,
            slot: fn.slot || 'FULL_DAY',
            eventId: event._id,
            eventFunctionId: fn._id,
            createdBy: req.user.id,
            status: 'CONFIRMED',
          });
        }
        for (const v of fn.assignedVendors || []) {
          if (v.vendorId) {
            await reserveResourceAtomic({
              resourceType: 'VENDOR',
              resourceId: v.vendorId,
              date: fn.date,
              slot: fn.slot || 'FULL_DAY',
              eventId: event._id,
              eventFunctionId: fn._id,
              createdBy: req.user.id,
              status: 'CONFIRMED',
            });
          }
        }
      }
    } catch (reservationError) {
      if (!wasAlreadyConfirmed) {
        await releaseEventReservations(event._id).catch((cleanupErr) => {
          logger.warn('BOOKING', 'Failed to roll back partial event reservations', formatErrorDetails(cleanupErr, { eventId: String(event._id) }));
        });
      }
      throw reservationError;
    }

    event.bookingStatus = 'CONFIRMED';
    event.statusHistory.push({
      status: 'CONFIRMED',
      changedBy: req.user.id,
      reason: 'Availability rechecked, resources reserved, and booking confirmed',
    });
    await event.save();

    // Ensure at least one booking deposit milestone exists if none recorded yet
    const existingPayments = await Payment.countDocuments({ eventId: event._id });
    if (existingPayments === 0) {
      const approvedVer = approvedQuote.versions.find(
        (v) => v.versionNumber === approvedQuote.currentVersion
      );
      const total = approvedVer?.grandTotal || 0;
      if (total > 0) {
        await Payment.create([
          {
            eventId: event._id,
            customerId: event.customerId,
            quotationId: approvedQuote._id,
            milestoneName: 'Booking Confirmation Advance (30%)',
            amount: Math.round(total * 0.3),
            status: 'PENDING',
            recordedBy: req.user.id,
          },
          {
            eventId: event._id,
            customerId: event.customerId,
            quotationId: approvedQuote._id,
            milestoneName: 'Pre-Event Production Milestone (50%)',
            amount: Math.round(total * 0.5),
            status: 'PENDING',
            recordedBy: req.user.id,
          },
          {
            eventId: event._id,
            customerId: event.customerId,
            quotationId: approvedQuote._id,
            milestoneName: 'Final Settlement (20%)',
            amount: total - Math.round(total * 0.3) - Math.round(total * 0.5),
            status: 'PENDING',
            recordedBy: req.user.id,
          },
        ]);
      }
    }

    const customer = await User.findById(event.customerId);
    if (customer?.email) {
      dispatchEmailNotification({
        userId: customer._id,
        to: customer.email,
        eventType: 'EVENT_CONFIRMED',
        templateType: 'DEFAULT',
        data: {
          name: customer.name,
          subject: `Event Confirmed: ${event.eventName}`,
          title: 'Event Booking Confirmed',
          message: `Your event ${event.eventName} (${event.eventCode}) is now CONFIRMED following availability verification and quotation approval.`,
        },
        requestId: req.requestId,
      }).catch((err) => {
        logger.warn('EMAIL', 'Failed to send event confirmation email', formatErrorDetails(err, { eventId: String(event._id), requestId: req.requestId }));
      });
    }
    await createInAppNotification({
      userId: event.customerId,
      eventType: 'EVENT_CONFIRMED',
      subject: `Confirmed: ${event.eventName}`,
      message: `Your celebration ${event.eventName} is confirmed.`,
    });

    logger.info('BOOKING', 'Booking created/confirmed successfully', {
      eventId: String(event._id),
      eventCode: event.eventCode,
      requestId: req.requestId,
    });

    await recordAuditLog({
      req,
      action: 'EVENT_CONFIRMED',
      targetType: 'Event',
      targetId: event._id,
    });

    return res.status(200).json({
      success: true,
      message: 'Event confirmed with concurrency-safe venue and vendor reservations.',
      event,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: createEventFunction
 * Route: POST /api/events/:id/functions
 * Method: POST
 * Description: Adds a function/sub-event to a parent event and reserves venues/vendors immediately if the parent event is already CONFIRMED.
 * Access: Admin, Event Manager, Customer
 * Request Body: date (YYYY-MM-DD), functionType, title, startTime, endTime, slot, venueId, customVenueName, guestCount, menuId, services, assignedVendors, runSheet, requirements
 * URL Params: id (parent event ID)
 * Query Params: None
 * Response: 201 with created eventFunction object.
 */
export async function createEventFunction(req, res, next) {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return next(new ApiError(404, 'Parent event not found.'));

    const {
      functionType = 'Wedding',
      title,
      date,
      startTime = '18:00',
      endTime = '23:00',
      slot = 'EVENING',
      venueId = null,
      customVenueName = '',
      guestCount,
      menuId = null,
      services = [],
      assignedVendors = [],
      runSheet = [],
      requirements = '',
    } = req.body || {};

    if (!date) return next(new ApiError(400, 'Function date (YYYY-MM-DD) is required.'));

    const fnDoc = await EventFunction.create({
      eventId: event._id,
      functionType,
      title: String(title || `${event.eventName} — ${functionType}`).trim(),
      date: String(date).trim(),
      startTime,
      endTime,
      slot,
      venueId: venueId || null,
      customVenueName,
      guestCount: Math.max(1, Number(guestCount) || event.guestCount),
      menuId: menuId || null,
      services: Array.isArray(services) ? services : [],
      assignedVendors: Array.isArray(assignedVendors) ? assignedVendors : [],
      runSheet: Array.isArray(runSheet) ? runSheet : [],
      requirements: String(requirements).slice(0, 2000),
    });

    // If event is already CONFIRMED, reserve immediately!
    if (event.bookingStatus === 'CONFIRMED') {
      if (fnDoc.venueId) {
        await reserveResourceAtomic({
          resourceType: 'VENUE',
          resourceId: fnDoc.venueId,
          date: fnDoc.date,
          slot: fnDoc.slot,
          eventId: event._id,
          eventFunctionId: fnDoc._id,
          createdBy: req.user.id,
        });
      }
      for (const v of fnDoc.assignedVendors || []) {
        if (v.vendorId) {
          await reserveResourceAtomic({
            resourceType: 'VENDOR',
            resourceId: v.vendorId,
            date: fnDoc.date,
            slot: fnDoc.slot,
            eventId: event._id,
            eventFunctionId: fnDoc._id,
            createdBy: req.user.id,
          });
        }
      }
    }

    event.numberOfFunctions = await EventFunction.countDocuments({ eventId: event._id });
    await event.save();

    logger.info('BOOKING', 'Event created in INQUIRY status', {
      eventId: String(event._id),
      eventCode: event.eventCode,
      userId: req.user.id,
      requestId: req.requestId,
    });

    return res.status(201).json({
      success: true,
      message: 'Event function added.',
      eventFunction: fnDoc,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: updateEventFunction
 * Route: PATCH /api/events/functions/:functionId (also PATCH /api/event-functions/:functionId)
 * Method: PATCH
 * Description: Updates an event function, optionally reserves assigned resources, and syncs assignedVendors onto the parent Event.
 * Access: Admin, Event Manager
 * Request Body: functionType, title, date, startTime, endTime, slot, venueId, customVenueName, guestCount, menuId, services, assignedVendors, staffAssigned, runSheet, requirements, reserveNow
 * URL Params: functionId
 * Query Params: None
 * Response: 200 with updated eventFunction object.
 */
export async function updateEventFunction(req, res, next) {
  try {
    const fnDoc = await EventFunction.findById(req.params.functionId);
    if (!fnDoc) return next(new ApiError(404, 'Event function not found.'));

    const event = await Event.findById(fnDoc.eventId);
    if (!event) return next(new ApiError(404, 'Parent event not found.'));

    const fields = [
      'functionType',
      'title',
      'date',
      'startTime',
      'endTime',
      'slot',
      'venueId',
      'customVenueName',
      'guestCount',
      'menuId',
      'services',
      'assignedVendors',
      'staffAssigned',
      'runSheet',
      'requirements',
    ];
    for (const f of fields) {
      if (req.body[f] !== undefined) fnDoc[f] = req.body[f];
    }

    // Reserve any newly assigned venue/vendors if reserving requested or event is confirmed
    if (req.body.reserveNow || event.bookingStatus === 'CONFIRMED') {
      if (fnDoc.venueId) {
        await reserveResourceAtomic({
          resourceType: 'VENUE',
          resourceId: fnDoc.venueId,
          date: fnDoc.date,
          slot: fnDoc.slot,
          eventId: event._id,
          eventFunctionId: fnDoc._id,
          createdBy: req.user.id,
        });
      }
      for (const v of fnDoc.assignedVendors || []) {
        if (v.vendorId) {
          await reserveResourceAtomic({
            resourceType: 'VENDOR',
            resourceId: v.vendorId,
            date: fnDoc.date,
            slot: fnDoc.slot,
            eventId: event._id,
            eventFunctionId: fnDoc._id,
            createdBy: req.user.id,
          });
        }
      }
    }

    await fnDoc.save();

    // Sync assignedVendors onto parent Event for quick vendor dashboard lookup
    const allFns = await EventFunction.find({ eventId: event._id });
    const vendorMap = new Map();
    for (const f of allFns) {
      for (const av of f.assignedVendors || []) {
        if (av.vendorId) {
          vendorMap.set(String(av.vendorId), {
            vendorId: av.vendorId,
            category: av.serviceCategory || '',
            status: av.status || 'ASSIGNED',
            agreedCost: av.agreedCost || 0,
            notes: av.notes || '',
          });
        }
      }
    }
    event.assignedVendors = Array.from(vendorMap.values());
    await event.save();

    return res.status(200).json({
      success: true,
      message: 'Event function updated.',
      eventFunction: fnDoc,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: addEventPaymentMilestone
 * Route: POST /api/events/:id/payments
 * Method: POST
 * Description: Records a payment milestone for an event, updates parent event paymentStatus, and notifies the customer.
 * Access: Admin
 * Request Body: milestoneName, amount, paidAmount, status, dueDate, method, referenceId, notes
 * URL Params: id (event ID)
 * Query Params: None
 * Response: 201 with created payment milestone object.
 */
export async function addEventPaymentMilestone(req, res, next) {
  try {
    assertValidObjectId(req.params.id, 'event ID');
    const event = await Event.findById(req.params.id);
    if (!event) return next(new ApiError(404, 'Event not found.'));

    const {
      milestoneName,
      amount,
      paidAmount = 0,
      status = 'PENDING',
      dueDate = null,
      method = 'BANK_TRANSFER',
      referenceId = '',
      notes = '',
    } = req.body || {};

    if (!milestoneName || amount === undefined) {
      return next(new ApiError(400, 'milestoneName and amount are required.'));
    }
    if (!PAYMENT_STATUSES.includes(status)) {
      return next(new ApiError(400, 'Invalid payment status.'));
    }
    const validAmount = parseFiniteNumber(amount, 'amount', { min: 0 });
    const validPaidAmount = parseFiniteNumber(paidAmount, 'paidAmount', { min: 0 });
    const validDueDate = dueDate ? parseValidDate(dueDate, 'dueDate') : null;

    const payment = await Payment.create({
      eventId: event._id,
      customerId: event.customerId,
      quotationId: event.activeQuotationId || null,
      milestoneName: String(milestoneName).trim(),
      amount: validAmount,
      paidAmount: validPaidAmount,
      status,
      dueDate: validDueDate,
      method,
      referenceId,
      invoiceNumber: `INV-${Date.now().toString(36).toUpperCase()}`,
      paidAt: status === 'PAID' ? new Date() : null,
      notes,
      recordedBy: req.user.id,
    });

    await syncEventPaymentStatus(event);

    if (event.customerId) {
      createInAppNotification({
        userId: event.customerId,
        eventType: 'PAYMENT_UPDATE',
        subject: `Payment Milestone: ${payment.milestoneName}`,
        message: `₹${Number(payment.amount).toLocaleString('en-IN')} (${payment.status}) recorded for ${event.eventName}.`,
        metadata: { link: '/my-events', eventId: String(event._id) },
      }).catch((err) => {
        logger.warn('NOTIFICATION', 'Failed to send payment milestone notification', formatErrorDetails(err, { requestId: req.requestId }));
      });
    }

    logger.info('PAYMENT', 'Payment milestone recorded', {
      paymentId: String(payment._id),
      eventId: String(event._id),
      amount: payment.amount,
      status: payment.status,
      requestId: req.requestId,
    });

    await recordAuditLog({
      req,
      action: 'PAYMENT_MILESTONE_RECORDED',
      targetType: 'Payment',
      targetId: payment._id,
      details: { eventId: String(event._id), amount: payment.amount, status: payment.status },
    });

    logger.info('BOOKING', 'Event created in INQUIRY status', {
      eventId: String(event._id),
      eventCode: event.eventCode,
      userId: req.user.id,
      requestId: req.requestId,
    });

    return res.status(201).json({ success: true, payment });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: updatePaymentMilestone
 * Route: PATCH /api/events/payments/:paymentId
 * Method: PATCH
 * Description: Updates payment milestone status, paidAmount, refundAmount, method, or referenceId and syncs parent event paymentStatus.
 * Access: Admin
 * Request Body: status, paidAmount, refundAmount, method, referenceId, notes
 * URL Params: paymentId
 * Query Params: None
 * Response: 200 with updated payment object.
 */
export async function updatePaymentMilestone(req, res, next) {
  try {
    assertValidObjectId(req.params.paymentId, 'payment ID');
    const payment = await Payment.findById(req.params.paymentId);
    if (!payment) return next(new ApiError(404, 'Payment milestone not found.'));

    const { status, paidAmount, refundAmount, method, referenceId, notes } = req.body || {};
    if (status) {
      if (!PAYMENT_STATUSES.includes(status)) {
        return next(new ApiError(400, 'Invalid payment status.'));
      }
      payment.status = status;
    }
    if (paidAmount !== undefined) {
      payment.paidAmount = parseFiniteNumber(paidAmount, 'paidAmount', { min: 0 });
    }
    if (refundAmount !== undefined) {
      payment.refundAmount = parseFiniteNumber(refundAmount, 'refundAmount', { min: 0 });
      if (payment.refundAmount > 0) payment.refundedAt = new Date();
    }
    if (method) payment.method = method;
    if (referenceId !== undefined) payment.referenceId = String(referenceId).trim();
    if (notes !== undefined) payment.notes = String(notes).slice(0, 1000);
    if (status === 'PAID' && !payment.paidAt) {
      payment.paidAt = new Date();
      if (!payment.paidAmount) payment.paidAmount = payment.amount;
    }

    await payment.save();
    const event = await Event.findById(payment.eventId);
    if (event) {
      await syncEventPaymentStatus(event);
      if (event.customerId) {
        createInAppNotification({
          userId: event.customerId,
          eventType: 'PAYMENT_UPDATE',
          subject: `Payment Updated: ${payment.milestoneName}`,
          message: `Payment status updated to ${payment.status} for ${event.eventName}.`,
          metadata: { link: '/my-events', eventId: String(event._id) },
        }).catch((err) => {
          logger.warn('NOTIFICATION', 'Failed to send payment update notification', formatErrorDetails(err, { requestId: req.requestId }));
        });
      }
    }

    logger.info('PAYMENT', 'Payment verification/milestone updated', {
      paymentId: String(payment._id),
      status: payment.status,
      paidAmount: payment.paidAmount,
      requestId: req.requestId,
    });

    await recordAuditLog({
      req,
      action: 'PAYMENT_MILESTONE_UPDATED',
      targetType: 'Payment',
      targetId: payment._id,
      details: { status: payment.status, paidAmount: payment.paidAmount },
    });

    return res.status(200).json({ success: true, payment });
  } catch (error) {
    return next(error);
  }
}

async function syncEventPaymentStatus(event) {
  const all = await Payment.find({ eventId: event._id });
  const totalDue = all.reduce((s, p) => s + Number(p.amount || 0), 0);
  const totalPaid = all.reduce((s, p) => s + Number(p.paidAmount || 0), 0);
  const totalRefunded = all.reduce((s, p) => s + Number(p.refundAmount || 0), 0);

  if (totalRefunded > 0 && totalRefunded >= totalPaid) {
    event.paymentStatus = 'REFUNDED';
  } else if (totalPaid > 0 && totalPaid >= totalDue && totalDue > 0) {
    event.paymentStatus = 'PAID';
  } else if (totalPaid > 0) {
    event.paymentStatus = 'PARTIALLY_PAID';
  } else {
    event.paymentStatus = 'UNPAID';
  }
  await event.save();
}

/**
 * Controller: addEventExpense
 * Route: POST /api/events/:id/expenses
 * Method: POST
 * Description: Records a direct event expense for internal financial tracking and gross contribution calculations.
 * Access: Admin
 * Request Body: description, amount, category, paidAmount, paymentStatus, vendorId, billNumber, notes
 * URL Params: id (event ID)
 * Query Params: None
 * Response: 201 with created expense object.
 */
export async function addEventExpense(req, res, next) {
  try {
    assertValidObjectId(req.params.id, 'event ID');
    const event = await Event.findById(req.params.id);
    if (!event) return next(new ApiError(404, 'Event not found.'));

    const {
      category = 'VENDOR_COST',
      description,
      amount,
      paidAmount = 0,
      paymentStatus = 'UNPAID',
      vendorId = null,
      billNumber = '',
      notes = '',
    } = req.body || {};

    if (!description || amount === undefined) {
      return next(new ApiError(400, 'description and amount are required.'));
    }

    const validAmount = parseFiniteNumber(amount, 'amount', { min: 0 });
    const validPaidAmount = parseFiniteNumber(paidAmount, 'paidAmount', { min: 0 });

    const expense = await Expense.create({
      eventId: event._id,
      vendorId: vendorId || null,
      category,
      description: String(description).trim(),
      billNumber,
      amount: validAmount,
      paidAmount: validPaidAmount,
      paymentStatus,
      notes,
      recordedBy: req.user.id,
    });

    await recordAuditLog({
      req,
      action: 'EXPENSE_RECORDED',
      targetType: 'Expense',
      targetId: expense._id,
      details: { eventId: String(event._id), category, amount: expense.amount },
    });

    logger.info('BOOKING', 'Event created in INQUIRY status', {
      eventId: String(event._id),
      eventCode: event.eventCode,
      userId: req.user.id,
      requestId: req.requestId,
    });

    return res.status(201).json({ success: true, expense });
  } catch (error) {
    return next(error);
  }
}
