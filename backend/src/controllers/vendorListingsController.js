import mongoose from 'mongoose';
import ApiError from '../utils/ApiError.js';
import Vendor from '../models/Vendor.js';
import User from '../models/User.js';
import VendorListing, { LISTING_TYPES } from '../models/VendorListing.js';
import VendorPackage from '../models/VendorPackage.js';
import VendorFunctionMapping from '../models/VendorFunctionMapping.js';
import WeddingFunction from '../models/WeddingFunction.js';
import VendorCategory from '../models/VendorCategory.js';
import Enquiry from '../models/Enquiry.js';
import { isSafeMediaUrl, slugify } from '../utils/sanitize.js';
import {
  enforceGroupOnlyRegistration,
  resolveVendorCategories,
} from '../services/vendorPolicyService.js';
import { createInAppNotification, dispatchEmailNotification } from '../services/notificationService.js';
import { recordAuditLog } from '../services/auditService.js';
import logger, { formatErrorDetails } from '../utils/logger.js';

/**
 * Controller: applyAsVendor
 * Route: POST /api/vendors/apply
 * Method: POST
 * Description: Upgrades an authenticated customer account to submit a new pending Vendor business profile and optional wedding function mappings.
 * Access: Private (Authenticated)
 * Request Body: businessName, description, ownerName, vendorType, primaryCategoryId, subcategoryIds, businessAddress, city, district, state, pincode, serviceAreas, serviceDistricts, teamSize, startingPrice, maxPrice, portfolio, portfolioUrls, documentUrls, weddingFunctionIds, categorySpecificDetails
 * URL Params: None
 * Query Params: None
 * Response: 201 with pending vendor profile and updated user object.
 */
export async function applyAsVendor(req, res, next) {
  try {
    const existingVendor = await Vendor.findOne({ userId: req.user.id });
    if (existingVendor) {
      return next(new ApiError(409, 'You already have a vendor business profile linked to this account.'));
    }

    const body = req.body || {};
    const businessName = String(body.businessName || '').trim();
    const ownerName = String(body.ownerName || req.user.name || '').trim();
    const description = String(body.description || '').trim();
    if (businessName.length < 2) return next(new ApiError(400, 'Business name is required.'));
    if (description.length < 15) return next(new ApiError(400, 'Description must be at least 15 characters.'));

    const catInfo = await resolveVendorCategories({
      vendorType: body.vendorType,
      primaryCategoryId: body.primaryCategoryId,
      subcategoryIds: body.subcategoryIds,
    });

    enforceGroupOnlyRegistration({
      isGroupOnly: catInfo.isGroupOnly,
      minTeamSize: catInfo.minTeamSize,
      teamSize: body.teamSize,
      businessName,
      categorySpecificDetails: body.categorySpecificDetails,
      vendorType: catInfo.primaryCat?.name || body.vendorType,
    });

    const serviceAreas = Array.isArray(body.serviceAreas)
      ? body.serviceAreas.filter(Boolean)
      : String(body.serviceAreas || body.city || req.user.city || 'Orai')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);

    const portfolio = Array.isArray(body.portfolio)
      ? body.portfolio
          .filter((p) => p && isSafeMediaUrl(p.url))
          .map((p) => ({
            type: p.type === 'VIDEO' ? 'VIDEO' : 'IMAGE',
            url: String(p.url).trim(),
            fileId: String(p.fileId || '').trim(),
            title: String(p.title || businessName).trim(),
          }))
      : (body.portfolioUrls || [])
          .filter((u) => isSafeMediaUrl(u))
          .map((u) => ({ type: 'IMAGE', url: u, title: 'Portfolio showcase' }));

    const documents = (body.documentUrls || []).filter((d) => d && isSafeMediaUrl(d.url));
    const uniqueSlug = `${slugify(businessName) || 'vendor'}-${Date.now().toString(36).slice(-5)}`;

    const vendor = await Vendor.create({
      userId: req.user.id,
      ownerName,
      businessName,
      slug: uniqueSlug,
      vendorType: catInfo.primaryCat?.name || body.vendorType,
      primaryCategoryId: catInfo.primaryCat?._id || null,
      subcategoryIds: catInfo.resolvedSubIds,
      additionalCategories: Array.isArray(body.additionalCategories) ? body.additionalCategories : [],
      isGroupOnly: catInfo.isGroupOnly,
      minTeamSize: catInfo.minTeamSize,
      description,
      businessAddress: String(body.businessAddress || '').trim(),
      city: String(body.city || req.user.city || 'Orai').trim(),
      district: String(body.district || 'Jalaun').trim(),
      state: String(body.state || 'Uttar Pradesh').trim(),
      pincode: String(body.pincode || '').trim(),
      serviceAreas: serviceAreas.length ? serviceAreas : ['Orai'],
      serviceDistricts: Array.isArray(body.serviceDistricts) && body.serviceDistricts.length ? body.serviceDistricts : ['Jalaun'],
      travelRadiusKm: Number(body.travelRadiusKm) || 50,
      experienceYears: Number(body.experienceYears) || 0,
      teamSize: Math.max(1, Number(body.teamSize) || 1),
      categorySpecificDetails: body.categorySpecificDetails || {},
      pricing: {
        startingPrice: body.startingPrice ? Number(body.startingPrice) : null,
        maxPrice: body.maxPrice ? Number(body.maxPrice) : null,
        unit: String(body.pricingUnit || '').trim(),
        displayLabel: body.startingPrice
          ? `Indicative from ₹${Number(body.startingPrice).toLocaleString('en-IN')}`
          : 'Custom quote',
        isPriceVerified: false,
      },
      portfolio,
      documents,
      status: 'pending',
      approvalStatus: 'PENDING_APPROVAL',
      operationalStatus: 'ACTIVE',
      isVerified: false,
    });

    const userDoc = await User.findById(req.user.id);
    if (userDoc && userDoc.role === 'CUSTOMER') {
      userDoc.role = 'VENDOR';
      await userDoc.save();
    }

    if (Array.isArray(body.weddingFunctionIds) && body.weddingFunctionIds.length > 0) {
      for (const fnId of body.weddingFunctionIds) {
        if (mongoose.Types.ObjectId.isValid(fnId)) {
          await VendorFunctionMapping.updateOne(
            { vendorId: vendor._id, listingId: null, functionId: fnId },
            { $setOnInsert: { isActive: true } },
            { upsert: true }
          );
        }
      }
    }

    await recordAuditLog({
      req,
      actorId: req.user.id,
      actorRole: 'VENDOR',
      action: 'VENDOR_APPLICATION_SUBMITTED',
      targetType: 'Vendor',
      targetId: vendor._id,
      details: { vendorType: vendor.vendorType },
    });

    return res.status(201).json({
      success: true,
      message: 'Vendor application submitted and awaiting Admin approval.',
      vendor: vendor.toJSON(),
      user: userDoc ? userDoc.toJSON() : req.user,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: listPublicVendorListings
 * Route: GET /api/vendors/listings
 * Method: GET
 * Description: Searches and filters approved, active vendor listings belonging to approved active vendors.
 * Access: Public
 * Request Body: None
 * URL Params: None
 * Query Params: q, category, subcategory, listingType, city, district, minPrice, maxPrice, minCapacity, minRating, functionSlug, featured, sort, page, limit
 * Response: 200 with listings array and pagination metadata.
 */
export async function listPublicVendorListings(req, res, next) {
  try {
    const {
      q = '',
      category = '',
      subcategory = '',
      listingType = '',
      city = '',
      district = '',
      minPrice,
      maxPrice,
      minCapacity,
      minRating,
      functionSlug = '',
      featured,
      sort = 'featured',
      page = 1,
      limit = 18,
    } = req.query;

    const approvedVendors = await Vendor.find({
      approvalStatus: 'APPROVED',
      operationalStatus: 'ACTIVE',
    }).select('_id');
    const approvedVendorIds = approvedVendors.map((v) => v._id);

    const filter = {
      vendorId: { $in: approvedVendorIds },
      approvalStatus: 'approved',
      isActive: true,
    };

    if (listingType && LISTING_TYPES.includes(String(listingType).toUpperCase())) {
      filter.listingType = String(listingType).toUpperCase();
    }

    if (category) {
      const catDoc = mongoose.Types.ObjectId.isValid(category)
        ? await VendorCategory.findById(category)
        : await VendorCategory.findOne({
            $or: [{ slug: String(category).toLowerCase() }, { name: new RegExp(String(category).trim(), 'i') }],
          });
      if (catDoc) {
        const subDocs = await VendorCategory.find({ parentCategory: catDoc._id }).select('_id');
        const allIds = [catDoc._id, ...subDocs.map((s) => s._id)];
        filter.$or = [{ categoryId: { $in: allIds } }, { subcategoryIds: { $in: allIds } }];
      }
    }

    if (subcategory) {
      const subDoc = mongoose.Types.ObjectId.isValid(subcategory)
        ? await VendorCategory.findById(subcategory)
        : await VendorCategory.findOne({ slug: String(subcategory).toLowerCase() });
      if (subDoc) {
        filter.subcategoryIds = subDoc._id;
      }
    }

    if (city) {
      const cityRx = new RegExp(String(city).trim(), 'i');
      filter.$and = filter.$and || [];
      filter.$and.push({ $or: [{ city: cityRx }, { serviceCities: cityRx }] });
    }
    if (district) {
      filter.district = new RegExp(String(district).trim(), 'i');
    }
    if (minPrice !== undefined && minPrice !== '') {
      filter['pricing.startingPrice'] = { ...(filter['pricing.startingPrice'] || {}), $gte: Number(minPrice) };
    }
    if (maxPrice !== undefined && maxPrice !== '') {
      filter['pricing.startingPrice'] = { ...(filter['pricing.startingPrice'] || {}), $lte: Number(maxPrice) };
    }
    if (minCapacity) {
      filter['specifications.capacityMax'] = { $gte: Number(minCapacity) };
    }
    if (minRating) {
      filter['rating.average'] = { $gte: Number(minRating) };
    }
    if (featured === 'true') {
      filter.isFeatured = true;
    }

    if (functionSlug) {
      const fnDoc = await WeddingFunction.findOne({ slug: String(functionSlug).toLowerCase() });
      if (fnDoc) {
        const maps = await VendorFunctionMapping.find({ functionId: fnDoc._id, isActive: true });
        const mappedListingIds = maps.map((m) => m.listingId).filter(Boolean);
        const mappedVendorIds = maps.map((m) => m.vendorId).filter(Boolean);
        filter.$and = filter.$and || [];
        filter.$and.push({
          $or: [{ _id: { $in: mappedListingIds } }, { vendorId: { $in: mappedVendorIds } }],
        });
      }
    }

    if (q && String(q).trim()) {
      const qRx = new RegExp(String(q).trim(), 'i');
      filter.$and = filter.$and || [];
      filter.$and.push({
        $or: [{ title: qRx }, { description: qRx }, { city: qRx }, { district: qRx }],
      });
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(50, Math.max(1, Number(limit) || 18));

    const sortMap = {
      featured: { isFeatured: -1, 'rating.average': -1, createdAt: -1 },
      newest: { createdAt: -1 },
      rating_desc: { 'rating.average': -1, 'rating.totalReviews': -1 },
      price_asc: { 'pricing.startingPrice': 1, createdAt: -1 },
      price_desc: { 'pricing.startingPrice': -1, createdAt: -1 },
    };

    const [listings, total] = await Promise.all([
      VendorListing.find(filter)
        .populate('vendorId', 'businessName slug city isVerified isDemo rating')
        .populate('categoryId', 'name slug')
        .populate('subcategoryIds', 'name slug')
        .sort(sortMap[sort] || sortMap.featured)
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      VendorListing.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      listings,
      pagination: { page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) || 1 },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: getPublicVendorListingById
 * Route: GET /api/vendors/listings/:idOrSlug
 * Method: GET
 * Description: Retrieves a single vendor listing and its active packages (owner/admin can view non-public listings).
 * Access: Public (optional auth for owner/admin preview)
 * Request Body: None
 * URL Params: idOrSlug
 * Query Params: None
 * Response: 200 with listing and packages arrays.
 */
export async function getPublicVendorListingById(req, res, next) {
  try {
    const { idOrSlug } = req.params;
    const query = mongoose.Types.ObjectId.isValid(idOrSlug)
      ? { $or: [{ _id: idOrSlug }, { slug: idOrSlug.toLowerCase() }] }
      : { slug: idOrSlug.toLowerCase() };

    const listing = await VendorListing.findOne(query)
      .populate('vendorId', 'businessName slug city serviceAreas isVerified isDemo approvalStatus operationalStatus rating')
      .populate('categoryId', 'name slug')
      .populate('subcategoryIds', 'name slug');

    if (!listing) return next(new ApiError(404, 'Listing not found.'));

    const isOwner = req.user && String(listing.userId) === String(req.user.id);
    const isAdmin = req.user && req.user.role === 'ADMIN';
    const isVisible =
      listing.approvalStatus === 'approved' &&
      listing.isActive &&
      listing.vendorId?.approvalStatus === 'APPROVED' &&
      listing.vendorId?.operationalStatus === 'ACTIVE';

    if (!isVisible && !isOwner && !isAdmin) {
      return next(new ApiError(404, 'Listing is not publicly available.'));
    }

    const packages = await VendorPackage.find({
      vendorId: listing.vendorId._id,
      $or: [{ listingId: listing._id }, { listingId: null }],
      isActive: true,
    }).sort({ price: 1 });

    return res.status(200).json({ success: true, listing, packages });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: listMyVendorListings
 * Route: GET /api/vendors/me/listings
 * Method: GET
 * Description: Lists all listings created by the authenticated vendor.
 * Access: Vendor, Admin
 * Request Body: None
 * URL Params: None
 * Query Params: None
 * Response: 200 with listings array.
 */
export async function listMyVendorListings(req, res, next) {
  try {
    const listings = await VendorListing.find({ vendorId: req.vendor._id })
      .populate('categoryId', 'name slug')
      .populate('subcategoryIds', 'name slug')
      .sort({ createdAt: -1 });
    return res.status(200).json({ success: true, listings });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: createVendorListing
 * Route: POST /api/vendors/listings
 * Method: POST
 * Description: Creates a new vendor listing (auto-approved for Admin, pending approval for Vendor).
 * Access: Vendor, Admin
 * Request Body: title, listingType, venueSubType, categoryId, subcategoryIds, description, address, city, district, state, pincode, serviceCities, contactPhone, contactEmail, mapLocation, specifications, pricing, coverImage, coverImageFileId, images
 * URL Params: None
 * Query Params: None
 * Response: 201 with created listing object.
 */
export async function createVendorListing(req, res, next) {
  try {
    const b = req.body || {};
    if (!b.title || String(b.title).trim().length < 2) {
      return next(new ApiError(400, 'Listing title is required.'));
    }

    const slug = `${slugify(b.title) || 'listing'}-${Date.now().toString(36).slice(-5)}`;
    const safeImages = Array.isArray(b.images)
      ? b.images
          .filter((i) => i && isSafeMediaUrl(i.url || i))
          .map((i, idx) =>
            typeof i === 'string'
              ? { url: i.trim(), section: 'gallery', isPrimary: idx === 0 }
              : {
                  url: String(i.url).trim(),
                  fileId: String(i.fileId || '').trim(),
                  section: String(i.section || 'gallery').trim(),
                  title: String(i.title || '').trim(),
                  isPrimary: Boolean(i.isPrimary),
                }
          )
      : [];

    const primaryImg = b.coverImage && isSafeMediaUrl(b.coverImage)
      ? String(b.coverImage).trim()
      : safeImages.find((i) => i.isPrimary)?.url || safeImages[0]?.url || '';

    const listing = await VendorListing.create({
      vendorId: req.vendor._id,
      userId: req.user.id,
      title: String(b.title).trim().slice(0, 160),
      slug,
      listingType: LISTING_TYPES.includes(String(b.listingType || '').toUpperCase())
        ? String(b.listingType).toUpperCase()
        : 'GENERAL',
      venueSubType: String(b.venueSubType || '').trim(),
      categoryId: b.categoryId || req.vendor.primaryCategoryId || null,
      subcategoryIds: Array.isArray(b.subcategoryIds) ? b.subcategoryIds : req.vendor.subcategoryIds || [],
      description: String(b.description || '').trim().slice(0, 3000),
      address: String(b.address || '').trim(),
      city: String(b.city || req.vendor.city || 'Orai').trim(),
      district: String(b.district || req.vendor.district || 'Jalaun').trim(),
      state: String(b.state || req.vendor.state || 'Uttar Pradesh').trim(),
      pincode: String(b.pincode || '').trim(),
      serviceCities: Array.isArray(b.serviceCities) && b.serviceCities.length ? b.serviceCities : req.vendor.serviceAreas || ['Orai'],
      contactPhone: String(b.contactPhone || '').trim(),
      contactEmail: String(b.contactEmail || '').trim(),
      mapLocation: b.mapLocation || {},
      specifications: b.specifications || {},
      pricing: {
        startingPrice: Number(b.pricing?.startingPrice ?? b.startingPrice ?? 0) || 0,
        perPlatePrice: b.pricing?.perPlatePrice ? Number(b.pricing.perPlatePrice) : null,
        rentalPrice: b.pricing?.rentalPrice ? Number(b.pricing.rentalPrice) : null,
        additionalCharges: String(b.pricing?.additionalCharges || '').trim(),
        advanceRequired: String(b.pricing?.advanceRequired || '').trim(),
        unit: String(b.pricing?.unit || b.unit || 'per event').trim(),
        displayLabel:
          b.pricing?.startingPrice || b.startingPrice
            ? `From ₹${Number(b.pricing?.startingPrice ?? b.startingPrice).toLocaleString('en-IN')}`
            : 'Custom Quote',
      },
      coverImage: primaryImg,
      coverImageFileId: String(b.coverImageFileId || '').trim(),
      images: safeImages,
      approvalStatus: req.user.role === 'ADMIN' ? 'approved' : 'pending',
      isActive: true,
    });

    return res.status(201).json({
      success: true,
      message:
        listing.approvalStatus === 'approved'
          ? 'Listing published.'
          : 'Listing created and submitted for admin approval.',
      listing,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: updateVendorListing
 * Route: PATCH /api/vendors/listings/:id
 * Method: PATCH
 * Description: Updates a listing owned by the authenticated vendor (or Admin).
 * Access: Vendor (Owner), Admin
 * Request Body: Editable VendorListing fields
 * URL Params: id (listing ID)
 * Query Params: None
 * Response: 200 with updated listing object.
 */
export async function updateVendorListing(req, res, next) {
  try {
    const listing = await VendorListing.findById(req.params.id);
    if (!listing) return next(new ApiError(404, 'Listing not found.'));
    if (String(listing.vendorId) !== String(req.vendor._id) && req.user.role !== 'ADMIN') {
      return next(new ApiError(403, 'You can only edit your own listings.'));
    }

    const allowed = [
      'title',
      'listingType',
      'venueSubType',
      'categoryId',
      'subcategoryIds',
      'description',
      'address',
      'city',
      'district',
      'state',
      'pincode',
      'serviceCities',
      'contactPhone',
      'contactEmail',
      'mapLocation',
      'specifications',
      'pricing',
      'coverImage',
      'coverImageFileId',
      'images',
      'isActive',
    ];
    for (const k of allowed) {
      if (req.body[k] !== undefined) {
        listing[k] = req.body[k];
      }
    }
    await listing.save();

    return res.status(200).json({ success: true, message: 'Listing updated.', listing });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: deleteVendorListing
 * Route: DELETE /api/vendors/listings/:id
 * Method: DELETE
 * Description: Deletes a vendor listing and cleans up associated wedding function mappings.
 * Access: Vendor (Owner), Admin
 * Request Body: None
 * URL Params: id (listing ID)
 * Query Params: None
 * Response: 200 with deletion confirmation message.
 */
export async function deleteVendorListing(req, res, next) {
  try {
    const listing = await VendorListing.findById(req.params.id);
    if (!listing) return next(new ApiError(404, 'Listing not found.'));
    if (String(listing.vendorId) !== String(req.vendor._id) && req.user.role !== 'ADMIN') {
      return next(new ApiError(403, 'You can only delete your own listings.'));
    }
    await listing.deleteOne();
    await VendorFunctionMapping.deleteMany({ listingId: listing._id });
    return res.status(200).json({ success: true, message: 'Listing removed.' });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: listMyVendorPackages
 * Route: GET /api/vendors/me/packages
 * Method: GET
 * Description: Lists all packages created by the authenticated vendor.
 * Access: Vendor, Admin
 * Request Body: None
 * URL Params: None
 * Query Params: None
 * Response: 200 with packages array.
 */
export async function listMyVendorPackages(req, res, next) {
  try {
    const packages = await VendorPackage.find({ vendorId: req.vendor._id }).sort({ createdAt: -1 });
    return res.status(200).json({ success: true, packages });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: createVendorPackage
 * Route: POST /api/vendors/packages
 * Method: POST
 * Description: Creates a new service/event package for the authenticated vendor.
 * Access: Vendor, Admin
 * Request Body: title, listingId, categoryId, description, price, pricingUnit, minGuests, maxGuests, inclusions, exclusions, menuItems, liveCounters, deliverables, images
 * URL Params: None
 * Query Params: None
 * Response: 201 with created package object.
 */
export async function createVendorPackage(req, res, next) {
  try {
    const b = req.body || {};
    if (!b.title || String(b.title).trim().length < 2) {
      return next(new ApiError(400, 'Package title is required.'));
    }
    const pkg = await VendorPackage.create({
      vendorId: req.vendor._id,
      userId: req.user.id,
      listingId: b.listingId || null,
      categoryId: b.categoryId || req.vendor.primaryCategoryId || null,
      title: String(b.title).trim().slice(0, 160),
      description: String(b.description || '').trim(),
      price: Math.max(0, Number(b.price) || 0),
      pricingUnit: String(b.pricingUnit || 'per event').trim(),
      minGuests: b.minGuests ? Number(b.minGuests) : null,
      maxGuests: b.maxGuests ? Number(b.maxGuests) : null,
      inclusions: Array.isArray(b.inclusions) ? b.inclusions.filter(Boolean) : [],
      exclusions: Array.isArray(b.exclusions) ? b.exclusions.filter(Boolean) : [],
      menuItems: Array.isArray(b.menuItems) ? b.menuItems.filter(Boolean) : [],
      liveCounters: Array.isArray(b.liveCounters) ? b.liveCounters.filter(Boolean) : [],
      deliverables: Array.isArray(b.deliverables) ? b.deliverables.filter(Boolean) : [],
      images: Array.isArray(b.images) ? b.images.filter((i) => i && isSafeMediaUrl(i.url)) : [],
    });
    return res.status(201).json({ success: true, message: 'Package created.', package: pkg });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: updateVendorPackage
 * Route: PATCH /api/vendors/packages/:id
 * Method: PATCH
 * Description: Updates a package owned by the authenticated vendor (or Admin).
 * Access: Vendor (Owner), Admin
 * Request Body: Editable VendorPackage fields
 * URL Params: id (package ID)
 * Query Params: None
 * Response: 200 with updated package object.
 */
export async function updateVendorPackage(req, res, next) {
  try {
    const pkg = await VendorPackage.findById(req.params.id);
    if (!pkg) return next(new ApiError(404, 'Package not found.'));
    if (String(pkg.vendorId) !== String(req.vendor._id) && req.user.role !== 'ADMIN') {
      return next(new ApiError(403, 'You can only edit your own packages.'));
    }
    const allowed = ['title', 'listingId', 'description', 'price', 'pricingUnit', 'minGuests', 'maxGuests', 'inclusions', 'exclusions', 'menuItems', 'liveCounters', 'deliverables', 'images', 'isActive'];
    for (const k of allowed) {
      if (req.body[k] !== undefined) pkg[k] = req.body[k];
    }
    await pkg.save();
    return res.status(200).json({ success: true, message: 'Package updated.', package: pkg });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: deleteVendorPackage
 * Route: DELETE /api/vendors/packages/:id
 * Method: DELETE
 * Description: Deletes a package owned by the authenticated vendor (or Admin).
 * Access: Vendor (Owner), Admin
 * Request Body: None
 * URL Params: id (package ID)
 * Query Params: None
 * Response: 200 with confirmation message.
 */
export async function deleteVendorPackage(req, res, next) {
  try {
    const pkg = await VendorPackage.findById(req.params.id);
    if (!pkg) return next(new ApiError(404, 'Package not found.'));
    if (String(pkg.vendorId) !== String(req.vendor._id) && req.user.role !== 'ADMIN') {
      return next(new ApiError(403, 'You can only delete your own packages.'));
    }
    await pkg.deleteOne();
    return res.status(200).json({ success: true, message: 'Package removed.' });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: updateMyFunctionMappings
 * Route: PUT /api/vendors/me/functions
 * Method: PUT
 * Description: Replaces the authenticated vendor's wedding function associations (optionally scoped to a listingId).
 * Access: Vendor, Admin
 * Request Body: functionIds (array of ObjectIds), listingId (optional)
 * URL Params: None
 * Query Params: None
 * Response: 200 with populated functionMappings array.
 */
export async function updateMyFunctionMappings(req, res, next) {
  try {
    const { functionIds = [], listingId = null } = req.body || {};
    if (!Array.isArray(functionIds)) {
      return next(new ApiError(400, 'functionIds array is required.'));
    }

    const validIds = functionIds.filter((id) => mongoose.Types.ObjectId.isValid(id));
    await VendorFunctionMapping.deleteMany({
      vendorId: req.vendor._id,
      listingId: listingId || null,
    });

    const created = [];
    for (const fnId of validIds) {
      const doc = await VendorFunctionMapping.create({
        vendorId: req.vendor._id,
        listingId: listingId || null,
        functionId: fnId,
        isActive: true,
      });
      created.push(doc);
    }

    const populated = await VendorFunctionMapping.find({ vendorId: req.vendor._id })
      .populate('functionId', 'name slug displayOrder');

    return res.status(200).json({
      success: true,
      message: 'Wedding function associations updated.',
      functionMappings: populated,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: respondToVendorEnquiry
 * Route: PATCH /api/vendors/me/enquiries/:id/respond
 * Method: PATCH
 * Description: Sends a vendor's quote/message response to an assigned customer enquiry and notifies the customer in-app and via email.
 * Access: Vendor, Admin
 * Request Body: message, quotationAmount (optional)
 * URL Params: id (enquiry ID)
 * Query Params: None
 * Response: 200 with updated enquiry object.
 */
export async function respondToVendorEnquiry(req, res, next) {
  try {
    const { message, quotationAmount = null } = req.body || {};
    if (!message || String(message).trim().length < 2) {
      return next(new ApiError(400, 'Response message is required.'));
    }

    const enquiry = await Enquiry.findOne({
      _id: req.params.id,
      $or: [
        { vendorId: req.vendor._id },
        { referenceVendorId: req.vendor._id },
        { assignedVendorIds: req.vendor._id },
      ],
    });
    if (!enquiry) return next(new ApiError(404, 'Enquiry not found for your vendor account.'));

    enquiry.vendorResponse = {
      message: String(message).trim(),
      quotationAmount: quotationAmount !== null && quotationAmount !== '' ? Number(quotationAmount) : null,
      respondedAt: new Date(),
      respondedBy: req.user.id,
    };
    if (enquiry.status === 'NEW') {
      enquiry.status = 'QUOTED';
    }
    await enquiry.save();

    if (enquiry.customerId) {
      createInAppNotification({
        userId: enquiry.customerId,
        eventType: 'VENDOR_ENQUIRY_RESPONSE',
        subject: `Response from ${req.vendor.businessName}`,
        message: `${req.vendor.businessName} responded to your enquiry (${enquiry.referenceNumber}).`,
        metadata: { link: '/my-events', enquiryId: String(enquiry._id) },
      }).catch((err) => {
        logger.warn('NOTIFICATION', 'Failed to notify customer of vendor enquiry response', formatErrorDetails(err, { enquiryId: String(enquiry._id), requestId: req.requestId }));
      });
    }

    if (enquiry.contactInfo?.email) {
      dispatchEmailNotification({
        userId: enquiry.customerId || null,
        to: enquiry.contactInfo.email,
        eventType: 'VENDOR_ENQUIRY_RESPONSE',
        templateType: 'DEFAULT',
        data: {
          name: enquiry.contactInfo.fullName,
          subject: `Quote Response from ${req.vendor.businessName}`,
          title: 'Vendor Quotation Response',
          message: `${req.vendor.businessName} replied to ${enquiry.referenceNumber}: "${enquiry.vendorResponse.message}"${
            enquiry.vendorResponse.quotationAmount
              ? ` (Indicative Quote: ₹${Number(enquiry.vendorResponse.quotationAmount).toLocaleString('en-IN')})`
              : ''
          }`,
        },
        requestId: req.requestId,
      }).catch((err) => {
        logger.warn('EMAIL', 'Failed to email vendor enquiry response', formatErrorDetails(err, { enquiryId: String(enquiry._id), requestId: req.requestId }));
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Response sent to customer.',
      enquiry,
    });
  } catch (error) {
    return next(error);
  }
}
