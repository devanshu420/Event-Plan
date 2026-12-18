import ApiError from '../utils/ApiError.js';
import Vendor from '../models/Vendor.js';
import VendorCategory from '../models/VendorCategory.js';
import VendorService from '../models/VendorService.js';
import VendorAvailability from '../models/VendorAvailability.js';
import Enquiry from '../models/Enquiry.js';
import Event from '../models/Event.js';
import EventFunction from '../models/EventFunction.js';
import Quotation from '../models/Quotation.js';
import { isSafeMediaUrl } from '../utils/sanitize.js';
import { recordAuditLog } from '../services/auditService.js';
import mongoose from 'mongoose';

export async function listVendorCategories(_req, res, next) {
  try {
    const categories = await VendorCategory.find({ isActive: true }).sort({
      displayOrder: 1,
      name: 1,
    });
    return res.status(200).json({
      success: true,
      categories,
    });
  } catch (error) {
    return next(error);
  }
}

export async function listPublicVendors(req, res, next) {
  try {
    const {
      q = '',
      category = '',
      city = '',
      serviceArea = '',
      minPrice,
      maxPrice,
      verifiedOnly,
      sort = 'newest',
      page = 1,
      limit = 18,
    } = req.query;

    const filter = {
      approvalStatus: 'APPROVED',
      operationalStatus: 'ACTIVE',
    };

    if (category) {
      const rx = new RegExp(String(category).trim(), 'i');
      filter.$or = [{ vendorType: rx }, { additionalCategories: rx }];
    }
    if (city) {
      const cityRx = new RegExp(String(city).trim(), 'i');
      filter.$and = filter.$and || [];
      filter.$and.push({ $or: [{ city: cityRx }, { serviceAreas: cityRx }] });
    }
    if (serviceArea) {
      filter.serviceAreas = new RegExp(String(serviceArea).trim(), 'i');
    }
    if (verifiedOnly === 'true') {
      filter.isVerified = true;
    }
    if (minPrice !== undefined && minPrice !== '') {
      filter['pricing.startingPrice'] = {
        ...(filter['pricing.startingPrice'] || {}),
        $gte: Number(minPrice),
      };
    }
    if (maxPrice !== undefined && maxPrice !== '') {
      filter['pricing.startingPrice'] = {
        ...(filter['pricing.startingPrice'] || {}),
        $lte: Number(maxPrice),
      };
    }
    if (q && String(q).trim()) {
      const qRx = new RegExp(String(q).trim(), 'i');
      filter.$and = filter.$and || [];
      filter.$and.push({
        $or: [
          { businessName: qRx },
          { vendorType: qRx },
          { description: qRx },
          { city: qRx },
          { servicesSummary: qRx },
        ],
      });
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(50, Math.max(1, Number(limit) || 18));
    const skip = (pageNum - 1) * limitNum;

    const sortMap = {
      newest: { createdAt: -1 },
      price_asc: { 'pricing.startingPrice': 1, createdAt: -1 },
      price_desc: { 'pricing.startingPrice': -1, createdAt: -1 },
      experience_desc: { experienceYears: -1, createdAt: -1 },
    };

    const [vendors, total] = await Promise.all([
      Vendor.find(filter)
        .select('-adminNotes -rejectionReason -documents')
        .sort(sortMap[sort] || sortMap.newest)
        .skip(skip)
        .limit(limitNum),
      Vendor.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      vendors,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function getPublicVendorById(req, res, next) {
  try {
    const { idOrSlug } = req.params;
    const query = mongoose.Types.ObjectId.isValid(idOrSlug)
      ? { $or: [{ _id: idOrSlug }, { slug: idOrSlug.toLowerCase() }] }
      : { slug: idOrSlug.toLowerCase() };

    const vendor = await Vendor.findOne(query);
    if (!vendor) {
      return next(new ApiError(404, 'Vendor profile not found.'));
    }

    const isOwner = req.user && String(vendor.userId) === String(req.user.id);
    const isAdmin = req.user && req.user.role === 'ADMIN';
    const isPubliclyVisible =
      vendor.approvalStatus === 'APPROVED' && vendor.operationalStatus === 'ACTIVE';

    if (!isPubliclyVisible && !isOwner && !isAdmin) {
      return next(new ApiError(404, 'Vendor profile is not publicly available.'));
    }

    const services = await VendorService.find({ vendorId: vendor._id, isActive: true }).sort({
      createdAt: -1,
    });

    const sanitized = vendor.toJSON();
    if (!isOwner && !isAdmin) {
      delete sanitized.adminNotes;
      delete sanitized.rejectionReason;
      delete sanitized.documents;
    }

    return res.status(200).json({
      success: true,
      vendor: sanitized,
      services,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getMyVendorProfile(req, res, next) {
  try {
    const [services, availability] = await Promise.all([
      VendorService.find({ vendorId: req.vendor._id }).sort({ createdAt: -1 }),
      VendorAvailability.find({ vendorId: req.vendor._id }).sort({ date: 1 }),
    ]);

    return res.status(200).json({
      success: true,
      vendor: req.vendor.toJSON(),
      services,
      availability,
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateMyVendorProfile(req, res, next) {
  try {
    const vendor = req.vendor;
    const {
      ownerName,
      businessName,
      vendorType,
      additionalCategories,
      description,
      businessAddress,
      city,
      serviceAreas,
      travelRadiusKm,
      experienceYears,
      teamSize,
      facilities,
      servicesSummary,
      categorySpecificDetails,
      pricing,
      portfolio,
      profileImage,
      profileImageFileId,
    } = req.body || {};

    // Mass-assignment protection: NEVER allow vendor to change approvalStatus, operationalStatus, or isVerified
    if (ownerName !== undefined) vendor.ownerName = String(ownerName).trim().slice(0, 120);
    if (businessName !== undefined) vendor.businessName = String(businessName).trim().slice(0, 140);
    if (vendorType !== undefined) vendor.vendorType = String(vendorType).trim();
    if (Array.isArray(additionalCategories)) {
      vendor.additionalCategories = additionalCategories.map((c) => String(c).trim()).filter(Boolean);
    }
    if (description !== undefined) vendor.description = String(description).trim().slice(0, 3000);
    if (businessAddress !== undefined) vendor.businessAddress = String(businessAddress).trim().slice(0, 400);
    if (city !== undefined) vendor.city = String(city).trim().slice(0, 80);
    if (serviceAreas !== undefined) {
      vendor.serviceAreas = Array.isArray(serviceAreas)
        ? serviceAreas.map((s) => String(s).trim()).filter(Boolean)
        : String(serviceAreas)
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
    }
    if (travelRadiusKm !== undefined) vendor.travelRadiusKm = Math.max(0, Number(travelRadiusKm) || 0);
    if (experienceYears !== undefined) vendor.experienceYears = Math.max(0, Number(experienceYears) || 0);
    if (teamSize !== undefined) vendor.teamSize = Math.max(1, Number(teamSize) || 1);
    if (Array.isArray(facilities)) {
      vendor.facilities = facilities.map((f) => String(f).trim()).filter(Boolean).slice(0, 30);
    }
    if (Array.isArray(servicesSummary)) {
      vendor.servicesSummary = servicesSummary.map((s) => String(s).trim()).filter(Boolean).slice(0, 30);
    }
    if (categorySpecificDetails && typeof categorySpecificDetails === 'object') {
      vendor.categorySpecificDetails = {
        ...vendor.categorySpecificDetails?.toObject?.(),
        ...categorySpecificDetails,
      };
    }
    if (pricing && typeof pricing === 'object') {
      vendor.pricing = {
        ...vendor.pricing?.toObject?.(),
        startingPrice:
          pricing.startingPrice !== undefined && pricing.startingPrice !== ''
            ? Number(pricing.startingPrice)
            : vendor.pricing?.startingPrice ?? null,
        maxPrice:
          pricing.maxPrice !== undefined && pricing.maxPrice !== ''
            ? Number(pricing.maxPrice)
            : vendor.pricing?.maxPrice ?? null,
        pricingModel: pricing.pricingModel || vendor.pricing?.pricingModel || 'CUSTOM',
        unit: pricing.unit !== undefined ? String(pricing.unit).trim() : vendor.pricing?.unit || '',
        displayLabel:
          pricing.startingPrice !== undefined && pricing.startingPrice !== ''
            ? `Indicative from ₹${Number(pricing.startingPrice).toLocaleString('en-IN')}`
            : vendor.pricing?.displayLabel || 'Custom quote',
        // Vendors cannot self-verify pricing
        isPriceVerified: vendor.pricing?.isPriceVerified || false,
      };
    }
    if (profileImage !== undefined && isSafeMediaUrl(profileImage)) {
      vendor.profileImage = String(profileImage || '').trim();
      vendor.profileImageFileId = profileImage ? String(profileImageFileId || '').trim() : '';
    }
    if (Array.isArray(portfolio)) {
      vendor.portfolio = portfolio
        .filter((p) => p && isSafeMediaUrl(p.url))
        .slice(0, 30)
        .map((p) => ({
          type: p.type === 'VIDEO' ? 'VIDEO' : 'IMAGE',
          url: String(p.url).trim(),
          fileId: String(p.fileId || '').trim(),
          title: String(p.title || '').trim().slice(0, 120),
        }));
    }

    await vendor.save();
    return res.status(200).json({
      success: true,
      message: 'Vendor profile updated successfully.',
      vendor: vendor.toJSON(),
    });
  } catch (error) {
    return next(error);
  }
}

export async function listMyVendorServices(req, res, next) {
  try {
    const services = await VendorService.find({ vendorId: req.vendor._id }).sort({ createdAt: -1 });
    return res.status(200).json({ success: true, services });
  } catch (error) {
    return next(error);
  }
}

export async function createVendorService(req, res, next) {
  try {
    const {
      title,
      category,
      description = '',
      pricingModel = 'FIXED',
      unitPrice = 0,
      unitLabel = 'event',
      minQuantity = 1,
      maxQuantity = null,
      inclusions = [],
      exclusions = [],
      images = [],
      imageFileIds = [],
    } = req.body || {};

    if (!title || String(title).trim().length < 2) {
      return next(new ApiError(400, 'Service title is required.'));
    }

    const service = await VendorService.create({
      vendorId: req.vendor._id,
      userId: req.user.id,
      title: String(title).trim(),
      category: String(category || req.vendor.vendorType).trim(),
      description: String(description).trim().slice(0, 2000),
      pricingModel,
      unitPrice: Math.max(0, Number(unitPrice) || 0),
      unitLabel: String(unitLabel).trim() || 'event',
      minQuantity: Math.max(1, Number(minQuantity) || 1),
      maxQuantity: maxQuantity ? Number(maxQuantity) : null,
      inclusions: Array.isArray(inclusions) ? inclusions.filter(Boolean) : [],
      exclusions: Array.isArray(exclusions) ? exclusions.filter(Boolean) : [],
      images: Array.isArray(images) ? images.filter(isSafeMediaUrl) : [],
      imageFileIds: Array.isArray(imageFileIds) ? imageFileIds.map(String).filter(Boolean) : [],
    });

    return res.status(201).json({
      success: true,
      message: 'Service added to your vendor catalogue.',
      service,
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateVendorService(req, res, next) {
  try {
    const service = await VendorService.findById(req.params.id);
    if (!service) {
      return next(new ApiError(404, 'Vendor service not found.'));
    }
    if (String(service.vendorId) !== String(req.vendor._id) && req.user.role !== 'ADMIN') {
      return next(new ApiError(403, 'You can only edit your own services.'));
    }

    const allowedFields = [
      'title',
      'category',
      'description',
      'pricingModel',
      'unitPrice',
      'unitLabel',
      'minQuantity',
      'maxQuantity',
      'inclusions',
      'exclusions',
      'images',
      'imageFileIds',
      'isActive',
    ];
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        service[field] = req.body[field];
      }
    }
    await service.save();

    return res.status(200).json({
      success: true,
      message: 'Vendor service updated.',
      service,
    });
  } catch (error) {
    return next(error);
  }
}

export async function deleteVendorService(req, res, next) {
  try {
    const service = await VendorService.findById(req.params.id);
    if (!service) {
      return next(new ApiError(404, 'Vendor service not found.'));
    }
    if (String(service.vendorId) !== String(req.vendor._id) && req.user.role !== 'ADMIN') {
      return next(new ApiError(403, 'You can only delete your own services.'));
    }
    await service.deleteOne();
    return res.status(200).json({
      success: true,
      message: 'Service removed.',
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateMyAvailability(req, res, next) {
  try {
    const { date, slot = 'FULL_DAY', status = 'BLOCKED', notes = '' } = req.body || {};
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(String(date))) {
      return next(new ApiError(400, 'Please provide a valid date in YYYY-MM-DD format.'));
    }
    if (!['AVAILABLE', 'BLOCKED'].includes(status)) {
      return next(new ApiError(400, 'Status must be AVAILABLE or BLOCKED.'));
    }

    const record = await VendorAvailability.findOneAndUpdate(
      { vendorId: req.vendor._id, date, slot },
      { $set: { status, notes: String(notes).slice(0, 300) } },
      { upsert: true, new: true }
    );

    return res.status(200).json({
      success: true,
      message: `Availability updated for ${date}.`,
      availability: record,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getMyAssignedEnquiries(req, res, next) {
  try {
    const enquiries = await Enquiry.find({ assignedVendorIds: req.vendor._id })
      .select('referenceNumber city location eventType title preferredDates guestBreakdown selectedServices status createdAt')
      .sort({ createdAt: -1 });
    return res.status(200).json({ success: true, enquiries });
  } catch (error) {
    return next(error);
  }
}

export async function getMyAssignments(req, res, next) {
  try {
    const [events, functions, quotations] = await Promise.all([
      Event.find({ 'assignedVendors.vendorId': req.vendor._id })
        .select('eventCode eventName eventType city location preferredDates guestCount bookingStatus assignedVendors')
        .sort({ 'preferredDates.startDate': 1 }),
      EventFunction.find({ 'assignedVendors.vendorId': req.vendor._id })
        .select('eventId functionType title date startTime endTime guestCount customVenueName assignedVendors requirements')
        .sort({ date: 1 }),
      Quotation.find({ 'vendorQuotations.vendorId': req.vendor._id })
        .select('quotationNumber eventId status vendorQuotations')
        .sort({ createdAt: -1 }),
    ]);

    return res.status(200).json({
      success: true,
      events,
      functions,
      quotations,
    });
  } catch (error) {
    return next(error);
  }
}

export async function respondToAssignment(req, res, next) {
  try {
    const { eventId } = req.params;
    const { decision, notes = '' } = req.body || {};
    if (!['ACCEPTED', 'REJECTED'].includes(decision)) {
      return next(new ApiError(400, 'Decision must be ACCEPTED or REJECTED.'));
    }

    const event = await Event.findOne({
      _id: eventId,
      'assignedVendors.vendorId': req.vendor._id,
    });
    if (!event) {
      return next(new ApiError(404, 'Assigned event not found.'));
    }

    for (const entry of event.assignedVendors) {
      if (String(entry.vendorId) === String(req.vendor._id)) {
        entry.status = decision;
        if (notes) entry.notes = String(notes).slice(0, 500);
      }
    }
    await event.save();

    await EventFunction.updateMany(
      { eventId: event._id, 'assignedVendors.vendorId': req.vendor._id },
      { $set: { 'assignedVendors.$.status': decision } }
    );

    await recordAuditLog({
      req,
      actorId: req.user.id,
      actorRole: req.user.role,
      action: `VENDOR_ASSIGNMENT_${decision}`,
      targetType: 'Event',
      targetId: event._id,
      details: { vendorId: String(req.vendor._id) },
    });

    return res.status(200).json({
      success: true,
      message: `Assignment ${decision.toLowerCase()}.`,
      event,
    });
  } catch (error) {
    return next(error);
  }
}

export async function submitVendorQuotation(req, res, next) {
  try {
    const { eventId, quotedAmount, notes = '' } = req.body || {};
    if (!eventId || quotedAmount === undefined || Number(quotedAmount) < 0) {
      return next(new ApiError(400, 'Valid eventId and quotedAmount are required.'));
    }

    const event = await Event.findById(eventId);
    if (!event) {
      return next(new ApiError(404, 'Event not found.'));
    }

    let quotation = await Quotation.findOne({ eventId: event._id });
    if (!quotation) {
      quotation = await Quotation.create({
        quotationNumber: `UTS-QT-${Date.now().toString(36).toUpperCase()}`,
        eventId: event._id,
        enquiryId: event.enquiryId || null,
        customerId: event.customerId,
        status: 'DRAFT',
        versions: [],
      });
    }

    quotation.vendorQuotations.push({
      vendorId: req.vendor._id,
      vendorName: req.vendor.businessName,
      category: req.vendor.vendorType,
      quotedAmount: Number(quotedAmount),
      notes: String(notes).slice(0, 1000),
      status: 'SUBMITTED',
      submittedAt: new Date(),
    });
    await quotation.save();

    return res.status(201).json({
      success: true,
      message: 'Your quotation has been submitted to the event planning team.',
      quotationId: quotation._id,
    });
  } catch (error) {
    return next(error);
  }
}
