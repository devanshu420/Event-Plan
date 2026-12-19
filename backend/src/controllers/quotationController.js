import ApiError from '../utils/ApiError.js';
import Quotation from '../models/Quotation.js';
import Event from '../models/Event.js';
import Enquiry from '../models/Enquiry.js';
import User from '../models/User.js';
import { recalculateQuotationVersion } from '../services/quotationService.js';
import {
  createInAppNotification,
  dispatchEmailNotification,
} from '../services/notificationService.js';
import { recordAuditLog } from '../services/auditService.js';
import logger, { formatErrorDetails } from '../utils/logger.js';
import { assertValidObjectId } from '../utils/validation.js';

/**
 * Controller: createQuotation
 * Route: POST /api/quotations
 * Method: POST
 * Description: Creates a server-calculated quotation (v1) for an event and optionally notifies the customer and transitions the event to QUOTED.
 * Access: Admin, Event Manager
 * Request Body: eventId, title, items, platformFee, discount, taxes, taxRatePercent, additionalCharges, exclusions, termsAndConditions, validUntil, notes, sendToCustomer
 * URL Params: None
 * Query Params: None
 * Response: 201 with created quotation object.
 */
export async function createQuotation(req, res, next) {
  try {
    const {
      eventId,
      title = 'Event Quotation',
      items = [],
      platformFee = 0,
      discount = 0,
      taxes = 0,
      taxRatePercent,
      additionalCharges = 0,
      exclusions = [],
      termsAndConditions = '',
      validUntil = null,
      notes = '',
      sendToCustomer = true,
    } = req.body || {};

    if (!eventId) return next(new ApiError(400, 'eventId is required.'));
    assertValidObjectId(eventId, 'eventId');
    const event = await Event.findById(eventId);
    if (!event) return next(new ApiError(404, 'Event not found.'));

    const calc = recalculateQuotationVersion({
      items,
      platformFee,
      discount,
      taxes,
      taxRatePercent,
      additionalCharges,
    });

    const quotationNumber = `UTS-QT-${Date.now().toString(36).toUpperCase()}`;
    const versionObj = {
      versionNumber: 1,
      title: String(title).trim(),
      ...calc,
      exclusions: Array.isArray(exclusions) ? exclusions : [],
      termsAndConditions: String(termsAndConditions || ''),
      validUntil: validUntil ? new Date(validUntil) : null,
      notes: String(notes || ''),
      isLockedApproved: false,
      createdBy: req.user.id,
      createdAt: new Date(),
    };

    const quotation = await Quotation.create({
      quotationNumber,
      enquiryId: event.enquiryId || null,
      eventId: event._id,
      customerId: event.customerId,
      currentVersion: 1,
      status: sendToCustomer ? 'SENT' : 'DRAFT',
      versions: [versionObj],
    });

    event.activeQuotationId = quotation._id;
    if (sendToCustomer && event.bookingStatus === 'INQUIRY') {
      event.bookingStatus = 'QUOTED';
      event.statusHistory.push({
        status: 'QUOTED',
        changedBy: req.user.id,
        reason: `Quotation ${quotationNumber} v1 sent`,
      });
    }
    await event.save();

    if (event.enquiryId && sendToCustomer) {
      await Enquiry.findByIdAndUpdate(event.enquiryId, { $set: { status: 'QUOTED' } });
    }

    if (sendToCustomer) {
      const customer = await User.findById(event.customerId);
      if (customer?.email) {
        dispatchEmailNotification({
          userId: customer._id,
          to: customer.email,
          eventType: 'QUOTATION_GENERATED',
          templateType: 'QUOTATION_UPDATE',
          data: {
            name: customer.name,
            quotationNumber,
            versionNumber: 1,
            grandTotal: calc.grandTotal,
            title: 'New Quotation Available',
            summary: `A quotation (${quotationNumber}) for ${event.eventName} is ready for your review.`,
          },
          requestId: req.requestId,
        }).catch((err) => {
          logger.warn('EMAIL', 'Failed to send quotation email', formatErrorDetails(err, { quotationNumber, requestId: req.requestId }));
        });
      }
      await createInAppNotification({
        userId: event.customerId,
        eventType: 'QUOTATION_GENERATED',
        subject: `Quotation ${quotationNumber} Ready`,
        message: `Version 1 of your quotation for ${event.eventName} (INR ${calc.grandTotal.toLocaleString('en-IN')}) is ready.`,
      });
    }

    await recordAuditLog({
      req,
      action: 'QUOTATION_CREATED',
      targetType: 'Quotation',
      targetId: quotation._id,
      details: { quotationNumber, grandTotal: calc.grandTotal },
    });

    return res.status(201).json({
      success: true,
      message: 'Quotation created with server-validated totals.',
      quotation,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: listQuotations
 * Route: GET /api/quotations
 * Method: GET
 * Description: Lists quotations for the authenticated customer, or all quotations (optionally filtered by eventId) for ADMIN/EVENT_MANAGER.
 * Access: Private (Authenticated)
 * Request Body: None
 * URL Params: None
 * Query Params: eventId (optional, staff only)
 * Response: 200 with quotations array.
 */
export async function listQuotations(req, res, next) {
  try {
    const filter = {};
    if (!['ADMIN', 'EVENT_MANAGER'].includes(req.user.role)) {
      filter.customerId = req.user.id;
    } else if (req.query.eventId) {
      filter.eventId = req.query.eventId;
    }
    const quotations = await Quotation.find(filter)
      .populate('eventId', 'eventName eventType bookingStatus')
      .sort({ createdAt: -1 });
    return res.status(200).json({ success: true, quotations });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: getQuotationById
 * Route: GET /api/quotations/:id
 * Method: GET
 * Description: Retrieves a single quotation if owned by the requester or requested by ADMIN/EVENT_MANAGER.
 * Access: Private (Owner, Admin, or Event Manager)
 * Request Body: None
 * URL Params: id
 * Query Params: None
 * Response: 200 with quotation object (403/404 otherwise).
 */
export async function getQuotationById(req, res, next) {
  try {
    assertValidObjectId(req.params.id, 'quotation ID');
    const quotation = await Quotation.findById(req.params.id).populate(
      'eventId',
      'eventName eventType city bookingStatus'
    );
    if (!quotation) return next(new ApiError(404, 'Quotation not found.'));

    const isOwner = String(quotation.customerId) === String(req.user.id);
    const isStaff = ['ADMIN', 'EVENT_MANAGER'].includes(req.user.role);
    if (!isOwner && !isStaff) {
      return next(new ApiError(403, 'You do not have permission to view this quotation.'));
    }

    return res.status(200).json({ success: true, quotation });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: addQuotationVersion
 * Route: POST /api/quotations/:id/versions
 * Method: POST
 * Description: Appends an immutable revised version to an existing quotation and notifies the customer.
 * Access: Admin, Event Manager
 * Request Body: title, items, platformFee, discount, taxes, taxRatePercent, additionalCharges, exclusions, termsAndConditions, validUntil, notes
 * URL Params: id
 * Query Params: None
 * Response: 200 with updated quotation containing the new revision.
 */
export async function addQuotationVersion(req, res, next) {
  try {
    assertValidObjectId(req.params.id, 'quotation ID');
    const quotation = await Quotation.findById(req.params.id);
    if (!quotation) return next(new ApiError(404, 'Quotation not found.'));

    // Never overwrite an approved version; append a new immutable revision
    const nextVersionNumber = (quotation.versions?.length || 0) + 1;
    const calc = recalculateQuotationVersion(req.body || {});

    quotation.versions.push({
      versionNumber: nextVersionNumber,
      title: String(req.body?.title || `Revision ${nextVersionNumber}`).trim(),
      ...calc,
      exclusions: Array.isArray(req.body?.exclusions) ? req.body.exclusions : [],
      termsAndConditions: String(req.body?.termsAndConditions || ''),
      validUntil: req.body?.validUntil ? new Date(req.body.validUntil) : null,
      notes: String(req.body?.notes || ''),
      isLockedApproved: false,
      createdBy: req.user.id,
      createdAt: new Date(),
    });

    quotation.currentVersion = nextVersionNumber;
    quotation.status = 'SENT';
    await quotation.save();

    const customer = await User.findById(quotation.customerId);
    if (customer?.email) {
      dispatchEmailNotification({
        userId: customer._id,
        to: customer.email,
        eventType: 'QUOTATION_REVISED',
        templateType: 'QUOTATION_UPDATE',
        data: {
          name: customer.name,
          quotationNumber: quotation.quotationNumber,
          versionNumber: nextVersionNumber,
          grandTotal: calc.grandTotal,
          title: 'Revised Quotation Available',
          summary: `Version ${nextVersionNumber} of quotation ${quotation.quotationNumber} has been shared.`,
        },
        requestId: req.requestId,
      }).catch((err) => {
        logger.warn('EMAIL', 'Failed to send revised quotation email', formatErrorDetails(err, { quotationNumber: quotation.quotationNumber, requestId: req.requestId }));
      });
    }
    await createInAppNotification({
      userId: quotation.customerId,
      eventType: 'QUOTATION_REVISED',
      subject: `Quotation ${quotation.quotationNumber} Revised (v${nextVersionNumber})`,
      message: `A revised quotation (INR ${calc.grandTotal.toLocaleString('en-IN')}) is ready for review.`,
      metadata: { link: '/my-events', quotationId: String(quotation._id) },
    });

    await recordAuditLog({
      req,
      action: 'QUOTATION_VERSION_ADDED',
      targetType: 'Quotation',
      targetId: quotation._id,
      details: { versionNumber: nextVersionNumber, grandTotal: calc.grandTotal },
    });

    return res.status(200).json({
      success: true,
      message: `Quotation version ${nextVersionNumber} created and retained alongside prior versions.`,
      quotation,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: approveQuotation
 * Route: POST /api/quotations/:id/approve
 * Method: POST
 * Description: Locks and approves the active quotation version and moves the parent event to PENDING_CONFIRMATION.
 * Access: Private (Owning Customer or Admin)
 * Request Body: comment (optional)
 * URL Params: id
 * Query Params: None
 * Response: 200 with approved quotation and updated event.
 */
export async function approveQuotation(req, res, next) {
  try {
    assertValidObjectId(req.params.id, 'quotation ID');
    const quotation = await Quotation.findById(req.params.id);
    if (!quotation) return next(new ApiError(404, 'Quotation not found.'));

    if (String(quotation.customerId) !== String(req.user.id) && req.user.role !== 'ADMIN') {
      return next(new ApiError(403, 'Only the owning customer can approve this quotation.'));
    }

    if (quotation.status === 'APPROVED') {
      return next(new ApiError(400, 'This quotation version has already been approved.'));
    }
    if (quotation.status === 'REJECTED') {
      return next(new ApiError(400, 'A rejected quotation cannot be approved until a new revision is issued.'));
    }

    const activeVersion = quotation.versions.find(
      (v) => v.versionNumber === quotation.currentVersion
    );
    if (!activeVersion) {
      return next(new ApiError(400, 'No active quotation version found to approve.'));
    }

    activeVersion.isLockedApproved = true;
    quotation.status = 'APPROVED';
    quotation.customerResponse = {
      decision: 'APPROVED',
      comment: String(req.body?.comment || 'Approved by customer').slice(0, 1000),
      respondedAt: new Date(),
      respondedBy: req.user.id,
    };
    await quotation.save();

    // Moves event to PENDING_CONFIRMATION — final CONFIRMED status still requires availability check & booking confirmation
    const event = await Event.findById(quotation.eventId);
    if (event) {
      event.bookingStatus = 'PENDING_CONFIRMATION';
      event.statusHistory.push({
        status: 'PENDING_CONFIRMATION',
        changedBy: req.user.id,
        reason: `Customer approved quotation ${quotation.quotationNumber} v${quotation.currentVersion}`,
      });
      await event.save();
    }

    if (quotation.enquiryId) {
      await Enquiry.findByIdAndUpdate(quotation.enquiryId, { $set: { status: 'APPROVED' } });
    }

    await recordAuditLog({
      req,
      action: 'QUOTATION_APPROVED',
      targetType: 'Quotation',
      targetId: quotation._id,
      details: { version: quotation.currentVersion },
    });

    return res.status(200).json({
      success: true,
      message:
        'Quotation approved! Your event is now Pending Confirmation while our team finalizes venue/vendor availability and payment milestones.',
      quotation,
      event,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: rejectQuotation
 * Route: POST /api/quotations/:id/reject
 * Method: POST
 * Description: Records a customer rejection or revision request on a quotation.
 * Access: Private (Owning Customer or Admin)
 * Request Body: decision ('REJECTED' | 'REVISION_REQUESTED'), comment (optional)
 * URL Params: id
 * Query Params: None
 * Response: 200 with updated quotation object.
 */
export async function rejectQuotation(req, res, next) {
  try {
    assertValidObjectId(req.params.id, 'quotation ID');
    const quotation = await Quotation.findById(req.params.id);
    if (!quotation) return next(new ApiError(404, 'Quotation not found.'));

    if (String(quotation.customerId) !== String(req.user.id) && req.user.role !== 'ADMIN') {
      return next(new ApiError(403, 'Only the owning customer can respond to this quotation.'));
    }

    const { decision = 'REVISION_REQUESTED', comment = '' } = req.body || {};
    const finalDecision = decision === 'REJECTED' ? 'REJECTED' : 'REVISION_REQUESTED';

    quotation.status = finalDecision;
    quotation.customerResponse = {
      decision: finalDecision,
      comment: String(comment).slice(0, 1000),
      respondedAt: new Date(),
      respondedBy: req.user.id,
    };
    await quotation.save();

    await recordAuditLog({
      req,
      action: `QUOTATION_${finalDecision}`,
      targetType: 'Quotation',
      targetId: quotation._id,
      details: { comment },
    });

    return res.status(200).json({
      success: true,
      message:
        finalDecision === 'REJECTED'
          ? 'Quotation rejected.'
          : 'Revision request recorded for the planning team.',
      quotation,
    });
  } catch (error) {
    return next(error);
  }
}
