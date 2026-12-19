import ApiError from '../utils/ApiError.js';
import Vendor from '../models/Vendor.js';
import VendorCategory from '../models/VendorCategory.js';
import VendorListing from '../models/VendorListing.js';
import WeddingFunction from '../models/WeddingFunction.js';
import HomepageBanner from '../models/HomepageBanner.js';
import HomepageSection from '../models/HomepageSection.js';
import EventCollection from '../models/EventCollection.js';
import Location from '../models/Location.js';
import { slugify } from '../utils/sanitize.js';
import { createInAppNotification } from '../services/notificationService.js';
import { recordAuditLog } from '../services/auditService.js';
import logger, { formatErrorDetails } from '../utils/logger.js';

/**
 * Controller: adminListCategories
 * Route: GET /api/admin/categories
 * Method: GET
 * Description: Lists all vendor categories and subcategories regardless of active state.
 * Access: Admin
 * Request Body: None
 * URL Params: None
 * Query Params: None
 * Response: 200 with categories array.
 */
export async function adminListCategories(_req, res, next) {
  try {
    const categories = await VendorCategory.find().sort({ level: 1, displayOrder: 1, name: 1 });
    return res.status(200).json({ success: true, categories });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: adminCreateCategory
 * Route: POST /api/admin/categories
 * Method: POST
 * Description: Creates a level-1 vendor category or level-2 subcategory.
 * Access: Admin
 * Request Body: name, slug, description, parentCategory, image, imageFileId, icon, isFeatured, isGroupOnly, minTeamSize, displayOrder, seo
 * URL Params: None
 * Query Params: None
 * Response: 201 with created category object.
 */
export async function adminCreateCategory(req, res, next) {
  try {
    const { name, slug, description = '', parentCategory = null, image = '', imageFileId = '', icon = 'Sparkles', isFeatured = false, isGroupOnly = false, minTeamSize = 1, displayOrder = 0, seo = {} } = req.body || {};
    if (!name || String(name).trim().length < 2) {
      return next(new ApiError(400, 'Category name is required.'));
    }

    const cleanSlug = slugify(slug || name);
    const existing = await VendorCategory.findOne({ slug: cleanSlug });
    if (existing) return next(new ApiError(409, 'A category with this slug already exists.'));

    const level = parentCategory ? 2 : 1;
    const category = await VendorCategory.create({
      name: String(name).trim(),
      slug: cleanSlug,
      description: String(description).trim(),
      parentCategory: parentCategory || null,
      level,
      image: String(image || '').trim(),
      imageFileId: String(imageFileId || '').trim(),
      icon: String(icon || 'Sparkles').trim(),
      isFeatured: Boolean(isFeatured),
      isGroupOnly: Boolean(isGroupOnly),
      minTeamSize: Math.max(1, Number(minTeamSize) || 1),
      displayOrder: Number(displayOrder) || 0,
      seo,
    });

    await recordAuditLog({
      req,
      action: 'CATEGORY_CREATED',
      targetType: 'VendorCategory',
      targetId: category._id,
      details: { name: category.name, level },
    });

    return res.status(201).json({ success: true, category });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: adminUpdateCategory
 * Route: PATCH /api/admin/categories/:id
 * Method: PATCH
 * Description: Updates a vendor category's metadata, hierarchy level, or active state.
 * Access: Admin
 * Request Body: name, description, parentCategory, image, imageFileId, icon, isFeatured, isGroupOnly, minTeamSize, isActive, displayOrder, seo
 * URL Params: id (category ID)
 * Query Params: None
 * Response: 200 with updated category object.
 */
export async function adminUpdateCategory(req, res, next) {
  try {
    const category = await VendorCategory.findById(req.params.id);
    if (!category) return next(new ApiError(404, 'Category not found.'));

    const allowed = ['name', 'description', 'parentCategory', 'image', 'imageFileId', 'icon', 'isFeatured', 'isGroupOnly', 'minTeamSize', 'isActive', 'displayOrder', 'seo'];
    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        category[key] = req.body[key];
      }
    }
    category.level = category.parentCategory ? 2 : 1;
    await category.save();

    return res.status(200).json({ success: true, message: 'Category updated.', category });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: adminDeleteCategory
 * Route: DELETE /api/admin/categories/:id
 * Method: DELETE
 * Description: Deletes a vendor category, or safely deactivates it if existing vendors reference it.
 * Access: Admin
 * Request Body: None
 * URL Params: id (category ID)
 * Query Params: None
 * Response: 200 with deletion or deactivation confirmation.
 */
export async function adminDeleteCategory(req, res, next) {
  try {
    const category = await VendorCategory.findById(req.params.id);
    if (!category) return next(new ApiError(404, 'Category not found.'));

    const refCount = await Vendor.countDocuments({
      $or: [{ primaryCategoryId: category._id }, { subcategoryIds: category._id }],
    });
    if (refCount > 0) {
      category.isActive = false;
      await category.save();
      return res.status(200).json({
        success: true,
        message: 'Category deactivated safely because existing vendors reference it.',
        category,
      });
    }

    await category.deleteOne();
    return res.status(200).json({ success: true, message: 'Category deleted.' });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: adminListWeddingFunctions
 * Route: GET /api/admin/wedding-functions
 * Method: GET
 * Description: Lists all wedding functions for admin management.
 * Access: Admin
 * Request Body: None
 * URL Params: None
 * Query Params: None
 * Response: 200 with weddingFunctions array.
 */
export async function adminListWeddingFunctions(_req, res, next) {
  try {
    const weddingFunctions = await WeddingFunction.find().sort({ displayOrder: 1, name: 1 });
    return res.status(200).json({ success: true, weddingFunctions });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: adminUpdateWeddingFunction
 * Route: PATCH /api/admin/wedding-functions/:id
 * Method: PATCH
 * Description: Updates metadata, image, typicalServices, displayOrder, or active status for a wedding function.
 * Access: Admin
 * Request Body: name, description, image, imageFileId, typicalServices, displayOrder, isActive
 * URL Params: id (wedding function ID)
 * Query Params: None
 * Response: 200 with updated weddingFunction object.
 */
export async function adminUpdateWeddingFunction(req, res, next) {
  try {
    const fnDoc = await WeddingFunction.findById(req.params.id);
    if (!fnDoc) return next(new ApiError(404, 'Wedding function not found.'));
    const allowed = ['name', 'description', 'image', 'imageFileId', 'typicalServices', 'displayOrder', 'isActive'];
    for (const k of allowed) {
      if (req.body[k] !== undefined) fnDoc[k] = req.body[k];
    }
    await fnDoc.save();
    return res.status(200).json({ success: true, weddingFunction: fnDoc });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: adminListListings
 * Route: GET /api/admin/listings
 * Method: GET
 * Description: Lists vendor listings (optionally filtered by approvalStatus) for moderation.
 * Access: Admin
 * Request Body: None
 * URL Params: None
 * Query Params: approvalStatus (optional)
 * Response: 200 with listings array.
 */
export async function adminListListings(req, res, next) {
  try {
    const { approvalStatus } = req.query;
    const filter = {};
    if (approvalStatus) filter.approvalStatus = approvalStatus;
    const listings = await VendorListing.find(filter)
      .populate('vendorId', 'businessName city approvalStatus operationalStatus')
      .populate('categoryId', 'name slug')
      .sort({ createdAt: -1 })
      .limit(200);
    return res.status(200).json({ success: true, listings });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: adminModerateListing
 * Route: PATCH /api/admin/listings/:id/moderate
 * Method: PATCH
 * Description: Approves, rejects, or toggles featured status on a vendor listing and notifies the vendor owner.
 * Access: Admin
 * Request Body: approvalStatus, isFeatured, rejectionReason (optional)
 * URL Params: id (listing ID)
 * Query Params: None
 * Response: 200 with updated listing object.
 */
export async function adminModerateListing(req, res, next) {
  try {
    const { approvalStatus, isFeatured, rejectionReason = '' } = req.body || {};
    const listing = await VendorListing.findById(req.params.id);
    if (!listing) return next(new ApiError(404, 'Listing not found.'));

    if (approvalStatus) {
      if (!['pending', 'approved', 'rejected', 'archived'].includes(String(approvalStatus))) {
        return next(new ApiError(400, 'Invalid listing approvalStatus.'));
      }
      listing.approvalStatus = approvalStatus;
      if (approvalStatus === 'rejected') {
        listing.rejectionReason = String(rejectionReason).slice(0, 1000);
      } else if (approvalStatus === 'approved') {
        listing.rejectionReason = '';
      }
    }
    if (isFeatured !== undefined) listing.isFeatured = Boolean(isFeatured);
    await listing.save();

    createInAppNotification({
      userId: listing.userId,
      eventType: 'LISTING_MODERATION',
      subject: `Listing ${listing.approvalStatus}: ${listing.title}`,
      message: `Your listing "${listing.title}" is now ${listing.approvalStatus}.`,
      metadata: { link: '/vendor/dashboard', listingId: String(listing._id) },
    }).catch((err) => {
      logger.warn('NOTIFICATION', 'Failed to send listing moderation notification', formatErrorDetails(err, { listingId: String(listing._id), requestId: req.requestId }));
    });

    return res.status(200).json({ success: true, message: 'Listing updated.', listing });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: adminToggleVendorFeatured
 * Route: PATCH /api/admin/vendors/:id/feature
 * Method: PATCH
 * Description: Sets or toggles the featured status of a vendor profile.
 * Access: Admin
 * Request Body: isFeatured (optional boolean)
 * URL Params: id (vendor ID)
 * Query Params: None
 * Response: 200 with updated vendor object.
 */
export async function adminToggleVendorFeatured(req, res, next) {
  try {
    const vendor = await Vendor.findById(req.params.id);
    if (!vendor) return next(new ApiError(404, 'Vendor not found.'));
    vendor.isFeatured = req.body?.isFeatured !== undefined ? Boolean(req.body.isFeatured) : !vendor.isFeatured;
    await vendor.save();
    return res.status(200).json({ success: true, message: `Vendor featured status: ${vendor.isFeatured}`, vendor });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: adminRequestVendorInfo
 * Route: POST /api/admin/vendors/:id/request-info
 * Method: POST
 * Description: Moves a vendor to UNDER_REVIEW and sends an in-app action-needed notification requesting updated documents/portfolio.
 * Access: Admin
 * Request Body: message (optional)
 * URL Params: id (vendor ID)
 * Query Params: None
 * Response: 200 with updated vendor object.
 */
export async function adminRequestVendorInfo(req, res, next) {
  try {
    const { message = 'Please update your portfolio and verification documents for review.' } = req.body || {};
    const vendor = await Vendor.findById(req.params.id);
    if (!vendor) return next(new ApiError(404, 'Vendor not found.'));
    vendor.approvalStatus = 'UNDER_REVIEW';
    vendor.status = 'under_review';
    vendor.adminNotes = String(message).slice(0, 2000);
    await vendor.save();

    await createInAppNotification({
      userId: vendor.userId,
      eventType: 'VENDOR_INFO_REQUESTED',
      subject: `Action Needed: ${vendor.businessName}`,
      message: vendor.adminNotes,
      metadata: { link: '/vendor/dashboard' },
    });

    return res.status(200).json({ success: true, message: 'Information request sent to vendor.', vendor });
  } catch (error) {
    return next(error);
  }
}

// Homepage CMS CRUD
/**
 * Controller: adminGetCmsOverview
 * Route: GET /api/admin/cms
 * Method: GET
 * Description: Returns all homepage banners, sections, collections, and locations for CMS management.
 * Access: Admin
 * Request Body: None
 * URL Params: None
 * Query Params: None
 * Response: 200 with banners, sections, collections, and locations arrays.
 */
export async function adminGetCmsOverview(_req, res, next) {
  try {
    const [banners, sections, collections, locations] = await Promise.all([
      HomepageBanner.find().sort({ displayOrder: 1, createdAt: -1 }),
      HomepageSection.find().sort({ displayOrder: 1 }),
      EventCollection.find().sort({ kind: 1, displayOrder: 1 }),
      Location.find().sort({ displayOrder: 1 }),
    ]);
    return res.status(200).json({ success: true, banners, sections, collections, locations });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: adminCreateBanner
 * Route: POST /api/admin/cms/banners
 * Method: POST
 * Description: Creates a new homepage banner item.
 * Access: Admin
 * Request Body: HomepageBanner schema fields
 * URL Params: None
 * Query Params: None
 * Response: 201 with created banner object.
 */
export async function adminCreateBanner(req, res, next) {
  try {
    const banner = await HomepageBanner.create(req.body);
    return res.status(201).json({ success: true, banner });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: adminUpdateBanner
 * Route: PATCH /api/admin/cms/banners/:id
 * Method: PATCH
 * Description: Updates an existing homepage banner by ID.
 * Access: Admin
 * Request Body: Partial HomepageBanner schema fields
 * URL Params: id (banner ID)
 * Query Params: None
 * Response: 200 with updated banner object.
 */
export async function adminUpdateBanner(req, res, next) {
  try {
    const banner = await HomepageBanner.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true });
    if (!banner) return next(new ApiError(404, 'Banner not found.'));
    return res.status(200).json({ success: true, banner });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: adminDeleteBanner
 * Route: DELETE /api/admin/cms/banners/:id
 * Method: DELETE
 * Description: Deletes a homepage banner by ID.
 * Access: Admin
 * Request Body: None
 * URL Params: id (banner ID)
 * Query Params: None
 * Response: 200 with confirmation message.
 */
export async function adminDeleteBanner(req, res, next) {
  try {
    const deleted = await HomepageBanner.findByIdAndDelete(req.params.id);
    if (!deleted) return next(new ApiError(404, 'Banner not found.'));
    return res.status(200).json({ success: true, message: 'Banner removed.' });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: adminUpdateSection
 * Route: PATCH /api/admin/cms/sections/:sectionKey
 * Method: PATCH
 * Description: Updates a homepage section's visibility, title, ordering, or configuration by sectionKey.
 * Access: Admin
 * Request Body: Partial HomepageSection schema fields
 * URL Params: sectionKey
 * Query Params: None
 * Response: 200 with updated section object.
 */
export async function adminUpdateSection(req, res, next) {
  try {
    const section = await HomepageSection.findOneAndUpdate(
      { sectionKey: req.params.sectionKey },
      { $set: req.body },
      { new: true }
    );
    if (!section) return next(new ApiError(404, 'Section not found.'));
    return res.status(200).json({ success: true, section });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: adminCreateCollection
 * Route: POST /api/admin/cms/collections
 * Method: POST
 * Description: Creates a new EventCollection item (story, trending event, or curated collection).
 * Access: Admin
 * Request Body: EventCollection schema fields (title, kind, slug, etc.)
 * URL Params: None
 * Query Params: None
 * Response: 201 with created collection object.
 */
export async function adminCreateCollection(req, res, next) {
  try {
    const b = req.body || {};
    const slug = slugify(b.slug || `${b.kind || 'collection'}-${b.title || Date.now()}`);
    const collection = await EventCollection.create({ ...b, slug });
    return res.status(201).json({ success: true, collection });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: adminUpdateCollection
 * Route: PATCH /api/admin/cms/collections/:id
 * Method: PATCH
 * Description: Updates an EventCollection item by ID.
 * Access: Admin
 * Request Body: Partial EventCollection schema fields
 * URL Params: id (collection ID)
 * Query Params: None
 * Response: 200 with updated collection object.
 */
export async function adminUpdateCollection(req, res, next) {
  try {
    const collection = await EventCollection.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true });
    if (!collection) return next(new ApiError(404, 'Collection item not found.'));
    return res.status(200).json({ success: true, collection });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: adminDeleteCollection
 * Route: DELETE /api/admin/cms/collections/:id
 * Method: DELETE
 * Description: Deletes an EventCollection item by ID.
 * Access: Admin
 * Request Body: None
 * URL Params: id (collection ID)
 * Query Params: None
 * Response: 200 with confirmation message.
 */
export async function adminDeleteCollection(req, res, next) {
  try {
    const deleted = await EventCollection.findByIdAndDelete(req.params.id);
    if (!deleted) return next(new ApiError(404, 'Collection item not found.'));
    return res.status(200).json({ success: true, message: 'Collection item deleted.' });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: adminCreateLocation
 * Route: POST /api/admin/cms/locations
 * Method: POST
 * Description: Adds a new service location entry to the CMS.
 * Access: Admin
 * Request Body: Location schema fields (name, slug, etc.)
 * URL Params: None
 * Query Params: None
 * Response: 201 with created location object.
 */
export async function adminCreateLocation(req, res, next) {
  try {
    const b = req.body || {};
    if (!b.name || String(b.name).trim().length < 2) {
      return next(new ApiError(400, 'Location name is required.'));
    }
    const slug = slugify(b.slug || b.name);
    const location = await Location.create({ ...b, name: String(b.name).trim(), slug });
    return res.status(201).json({ success: true, location });
  } catch (error) {
    return next(error);
  }
}
