import mongoose from 'mongoose';
import ApiError from '../utils/ApiError.js';
import Review, { REVIEW_STATUSES } from '../models/Review.js';
import Vendor from '../models/Vendor.js';
import VendorListing from '../models/VendorListing.js';
import Event from '../models/Event.js';
import EventFunction from '../models/EventFunction.js';
import { isSafeMediaUrl } from '../utils/sanitize.js';
import { createInAppNotification } from '../services/notificationService.js';
import logger, { formatErrorDetails } from '../utils/logger.js';
import { assertValidObjectId } from '../utils/validation.js';

export async function recalculateRatings({ vendorId, listingId = null }) {
  const vendorObjId = new mongoose.Types.ObjectId(String(vendorId));
  const stats = await Review.aggregate([
    { $match: { vendorId: vendorObjId, status: 'PUBLISHED' } },
    {
      $group: {
        _id: '$rating',
        count: { $sum: 1 },
      },
    },
  ]);

  const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let totalReviews = 0;
  let weightedSum = 0;

  for (const row of stats) {
    const star = Math.min(5, Math.max(1, Number(row._id)));
    distribution[star] = row.count;
    totalReviews += row.count;
    weightedSum += star * row.count;
  }

  const average = totalReviews > 0 ? Number((weightedSum / totalReviews).toFixed(2)) : 0;

  await Vendor.findByIdAndUpdate(vendorObjId, {
    $set: {
      'rating.average': average,
      'rating.totalReviews': totalReviews,
      'rating.distribution': distribution,
    },
  });

  if (listingId) {
    const listingObjId = new mongoose.Types.ObjectId(String(listingId));
    const lStats = await Review.aggregate([
      { $match: { listingId: listingObjId, status: 'PUBLISHED' } },
      { $group: { _id: '$rating', count: { $sum: 1 } } },
    ]);
    const lDist = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    let lTotal = 0;
    let lSum = 0;
    for (const row of lStats) {
      const star = Math.min(5, Math.max(1, Number(row._id)));
      lDist[star] = row.count;
      lTotal += row.count;
      lSum += star * row.count;
    }
    const lAvg = lTotal > 0 ? Number((lSum / lTotal).toFixed(2)) : 0;
    await VendorListing.findByIdAndUpdate(listingObjId, {
      $set: {
        'rating.average': lAvg,
        'rating.totalReviews': lTotal,
        'rating.distribution': lDist,
      },
    });
  }

  return { average, totalReviews, distribution };
}

async function findEligibleBookingsForCustomerVendor(customerId, vendorId) {
  const events = await Event.find({
    customerId,
    bookingStatus: { $in: ['CONFIRMED', 'IN_PROGRESS', 'COMPLETED'] },
  })
    .select('_id eventName eventCode bookingStatus assignedVendors preferredDates')
    .sort({ createdAt: -1 });

  if (events.length === 0) return [];

  const eventIds = events.map((e) => e._id);
  const fns = await EventFunction.find({
    eventId: { $in: eventIds },
    'assignedVendors.vendorId': vendorId,
  }).select('eventId');
  const fnEventIds = new Set(fns.map((f) => String(f.eventId)));

  const matched = events.filter((ev) => {
    const onParent = (ev.assignedVendors || []).some(
      (av) => String(av.vendorId) === String(vendorId) && av.status !== 'REJECTED'
    );
    return onParent || fnEventIds.has(String(ev._id));
  });

  if (matched.length === 0) return [];

  const existingReviews = await Review.find({
    customerId,
    vendorId,
    bookingId: { $in: matched.map((e) => e._id) },
  }).select('bookingId');
  const reviewedBookingIds = new Set(existingReviews.map((r) => String(r.bookingId)));

  return matched.filter((e) => !reviewedBookingIds.has(String(e._id)));
}

/**
 * Controller: getVendorReviews
 * Route: GET /api/reviews/vendor/:vendorId
 * Method: GET
 * Description: Lists published reviews and rating summary for a vendor (optionally filtered by listingId).
 * Access: Public
 * Request Body: None
 * URL Params: vendorId
 * Query Params: listingId, page, limit (optional)
 * Response: 200 with reviews array, rating summary, and pagination metadata.
 */
export async function getVendorReviews(req, res, next) {
  try {
    const { vendorId } = req.params;
    assertValidObjectId(vendorId, 'vendorId');
    const { listingId = '', page = 1, limit = 15 } = req.query;

    const filter = { vendorId, status: 'PUBLISHED' };
    if (listingId && mongoose.Types.ObjectId.isValid(listingId)) {
      filter.listingId = listingId;
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(50, Math.max(1, Number(limit) || 15));

    const [reviews, total, vendor] = await Promise.all([
      Review.find(filter)
        .populate('customerId', 'name profileImage city')
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      Review.countDocuments(filter),
      Vendor.findById(vendorId).select('rating businessName'),
    ]);

    return res.status(200).json({
      success: true,
      reviews,
      rating: vendor?.rating || { average: 0, totalReviews: 0, distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } },
      pagination: { page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) || 1 },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: checkReviewEligibility
 * Route: GET /api/reviews/eligibility/:vendorId
 * Method: GET
 * Description: Checks whether the authenticated customer has unreviewed confirmed/completed bookings eligible to review the specified vendor.
 * Access: Private (Authenticated)
 * Request Body: None
 * URL Params: vendorId
 * Query Params: None
 * Response: 200 with eligible boolean, reason, and eligibleBookings array.
 */
export async function checkReviewEligibility(req, res, next) {
  try {
    const { vendorId } = req.params;
    assertValidObjectId(vendorId, 'vendorId');
    const vendor = await Vendor.findById(vendorId).select('userId businessName');
    if (!vendor) return next(new ApiError(404, 'Vendor not found.'));

    if (String(vendor.userId) === String(req.user.id)) {
      return res.status(200).json({
        success: true,
        eligible: false,
        reason: 'Vendors cannot review their own business.',
        eligibleBookings: [],
      });
    }

    const eligibleBookings = await findEligibleBookingsForCustomerVendor(req.user.id, vendor._id);
    return res.status(200).json({
      success: true,
      eligible: eligibleBookings.length > 0,
      reason:
        eligibleBookings.length > 0
          ? 'You have a verified booking eligible for review.'
          : 'Reviews can be submitted after a confirmed or completed booking with this vendor.',
      eligibleBookings,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: createReview
 * Route: POST /api/reviews
 * Method: POST
 * Description: Creates a verified booking review for a vendor, recalculates vendor/listing ratings, and notifies the vendor.
 * Access: Private (Customer with eligible confirmed/completed booking)
 * Request Body: vendorId, bookingId, rating (1-5), listingId (optional), title, comment, images
 * URL Params: None
 * Query Params: None
 * Response: 201 with created review and recalculated rating summary.
 */
export async function createReview(req, res, next) {
  try {
    const { vendorId, listingId = null, bookingId, rating, title = '', comment, images = [] } = req.body || {};

    if (!vendorId || !bookingId) {
      return next(new ApiError(400, 'vendorId and bookingId are required.'));
    }
    assertValidObjectId(vendorId, 'vendorId');
    assertValidObjectId(bookingId, 'bookingId');

    const numericRating = Number(rating);
    if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
      return next(new ApiError(400, 'Rating must be a whole number between 1 and 5.'));
    }

    const vendor = await Vendor.findById(vendorId);
    if (!vendor) return next(new ApiError(404, 'Vendor not found.'));

    if (String(vendor.userId) === String(req.user.id)) {
      return next(new ApiError(403, 'Vendors cannot submit reviews for their own business.'));
    }

    const eligibleBookings = await findEligibleBookingsForCustomerVendor(req.user.id, vendor._id);
    const matchingBooking = eligibleBookings.find((b) => String(b._id) === String(bookingId));
    if (!matchingBooking) {
      return next(
        new ApiError(
          403,
          'Only customers with a confirmed or completed booking for this vendor who have not yet reviewed this booking can submit a review.'
        )
      );
    }

    const safeImages = Array.isArray(images)
      ? images
          .filter((img) => img && isSafeMediaUrl(img.url || img))
          .slice(0, 6)
          .map((img) =>
            typeof img === 'string'
              ? { url: img.trim(), fileId: '' }
              : { url: String(img.url).trim(), fileId: String(img.fileId || '').trim() }
          )
      : [];

    const review = await Review.create({
      vendorId: vendor._id,
      listingId: listingId || null,
      customerId: req.user.id,
      bookingId: matchingBooking._id,
      rating: numericRating,
      title: String(title || '').trim().slice(0, 140),
      comment: String(comment || '').trim(),
      images: safeImages,
      isVerifiedBooking: true,
      status: 'PUBLISHED',
    });

    const summary = await recalculateRatings({ vendorId: vendor._id, listingId });

    createInAppNotification({
      userId: vendor.userId,
      eventType: 'NEW_VENDOR_REVIEW',
      subject: `New ${numericRating}★ Review on ${vendor.businessName}`,
      message: `${req.user.name} left a ${numericRating}-star verified review.`,
      metadata: { link: '/vendor/dashboard', reviewId: String(review._id) },
    }).catch((err) => {
      logger.warn('NOTIFICATION', 'Failed to notify vendor of new review', formatErrorDetails(err, { requestId: req.requestId }));
    });

    return res.status(201).json({
      success: true,
      message: 'Thank you for submitting your verified review.',
      review,
      rating: summary,
    });
  } catch (error) {
    if (error?.code === 11000) {
      return next(new ApiError(409, 'You have already submitted a review for this booking.'));
    }
    return next(error);
  }
}

/**
 * Controller: respondToReview
 * Route: PATCH /api/reviews/:id/respond
 * Method: PATCH
 * Description: Publishes a vendor owner's (or Admin's) response to a customer review.
 * Access: Private (Vendor Owner or Admin)
 * Request Body: comment
 * URL Params: id (review ID)
 * Query Params: None
 * Response: 200 with updated review object.
 */
export async function respondToReview(req, res, next) {
  try {
    const { comment } = req.body || {};
    if (!comment || String(comment).trim().length < 2) {
      return next(new ApiError(400, 'Please enter a response message.'));
    }

    const review = await Review.findById(req.params.id);
    if (!review) return next(new ApiError(404, 'Review not found.'));

    const vendor = await Vendor.findById(review.vendorId);
    if (!vendor) return next(new ApiError(404, 'Vendor not found.'));

    if (String(vendor.userId) !== String(req.user.id) && req.user.role !== 'ADMIN') {
      return next(new ApiError(403, 'Only the business owner can respond to this review.'));
    }

    review.vendorResponse = {
      comment: String(comment).trim().slice(0, 1500),
      respondedAt: new Date(),
      respondedBy: req.user.id,
    };
    await review.save();

    return res.status(200).json({
      success: true,
      message: 'Response published.',
      review,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: toggleHelpfulReview
 * Route: POST /api/reviews/:id/helpful
 * Method: POST
 * Description: Toggles the authenticated user's helpful vote on a review.
 * Access: Private (Authenticated)
 * Request Body: None
 * URL Params: id (review ID)
 * Query Params: None
 * Response: 200 with helpfulCount and voted boolean.
 */
export async function toggleHelpfulReview(req, res, next) {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) return next(new ApiError(404, 'Review not found.'));

    const uid = String(req.user.id);
    const exists = (review.helpfulVotes || []).some((v) => String(v) === uid);
    if (exists) {
      review.helpfulVotes = review.helpfulVotes.filter((v) => String(v) !== uid);
    } else {
      review.helpfulVotes.push(req.user.id);
    }
    await review.save();

    return res.status(200).json({
      success: true,
      helpfulCount: review.helpfulVotes.length,
      voted: !exists,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: reportReview
 * Route: POST /api/reviews/:id/report
 * Method: POST
 * Description: Reports a review to the moderation queue and auto-flags it once 3 distinct reports accumulate.
 * Access: Private (Authenticated)
 * Request Body: reason (optional)
 * URL Params: id (review ID)
 * Query Params: None
 * Response: 200 with report confirmation message.
 */
export async function reportReview(req, res, next) {
  try {
    const { reason = 'Inappropriate or inaccurate content' } = req.body || {};
    const review = await Review.findById(req.params.id);
    if (!review) return next(new ApiError(404, 'Review not found.'));

    const alreadyReported = (review.reports || []).some((r) => String(r.userId) === String(req.user.id));
    if (!alreadyReported) {
      review.reports.push({
        userId: req.user.id,
        reason: String(reason).trim().slice(0, 500),
      });
      if (review.reports.length >= 3 && review.status === 'PUBLISHED') {
        review.status = 'FLAGGED';
      }
      await review.save();
    }

    return res.status(200).json({
      success: true,
      message: 'Review reported to moderation desk.',
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: adminModerateReview
 * Route: PATCH /api/admin/reviews/:id/status
 * Method: PATCH
 * Description: Updates a review's moderation status and recalculates vendor/listing rating aggregates.
 * Access: Admin
 * Request Body: status (PUBLISHED, HIDDEN, FLAGGED, etc.)
 * URL Params: id (review ID)
 * Query Params: None
 * Response: 200 with moderated review and updated rating summary.
 */
export async function adminModerateReview(req, res, next) {
  try {
    const { status } = req.body || {};
    if (!REVIEW_STATUSES.includes(status)) {
      return next(new ApiError(400, 'Invalid review status.'));
    }
    const review = await Review.findById(req.params.id);
    if (!review) return next(new ApiError(404, 'Review not found.'));

    review.status = status;
    await review.save();

    const summary = await recalculateRatings({
      vendorId: review.vendorId,
      listingId: review.listingId,
    });

    return res.status(200).json({
      success: true,
      message: `Review status updated to ${status}.`,
      review,
      rating: summary,
    });
  } catch (error) {
    return next(error);
  }
}
