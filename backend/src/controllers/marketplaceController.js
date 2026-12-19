import mongoose from 'mongoose';
import ApiError from '../utils/ApiError.js';
import VendorCategory from '../models/VendorCategory.js';
import WeddingFunction from '../models/WeddingFunction.js';
import VendorFunctionMapping from '../models/VendorFunctionMapping.js';
import Vendor from '../models/Vendor.js';
import VendorListing from '../models/VendorListing.js';
import HomepageBanner from '../models/HomepageBanner.js';
import HomepageSection from '../models/HomepageSection.js';
import EventCollection from '../models/EventCollection.js';
import Location from '../models/Location.js';
import SiteContent from '../models/SiteContent.js';

/**
 * Controller: getDynamicHomepage
 * Route: GET /api/homepage
 * Method: GET
 * Description: Aggregates dynamic homepage banners, sections, stories, trending events, collections, categories, wedding functions, locations, and featured/top-rated approved vendors and listings.
 * Access: Public
 * Request Body: None
 * URL Params: None
 * Query Params: city (optional, defaults to 'Orai')
 * Response: 200 with complete homepage content payload.
 */
export async function getDynamicHomepage(req, res, next) {
  try {
    const city = String(req.query.city || 'Orai').trim();
    const cityRx = new RegExp(city, 'i');

    const [
      banners,
      sections,
      stories,
      trendingEvents,
      collections,
      mainCategories,
      weddingFunctions,
      locations,
      siteContent,
      popularNearCity,
      featuredVendors,
      topRatedVendors,
      recentlyAddedVendors,
      featuredListings,
    ] = await Promise.all([
      HomepageBanner.find({ isActive: true }).sort({ displayOrder: 1, createdAt: -1 }),
      HomepageSection.find({ isVisible: true }).sort({ displayOrder: 1 }),
      EventCollection.find({ kind: 'STORY', isActive: true }).sort({ displayOrder: 1 }),
      EventCollection.find({ kind: 'TRENDING_EVENT', isActive: true }).sort({ displayOrder: 1 }),
      EventCollection.find({ kind: 'COLLECTION', isActive: true }).sort({ displayOrder: 1 }),
      VendorCategory.find({ level: 1, isActive: true }).sort({ isFeatured: -1, displayOrder: 1, name: 1 }),
      WeddingFunction.find({ isActive: true }).sort({ displayOrder: 1 }),
      Location.find({ isActive: true }).sort({ displayOrder: 1 }),
      SiteContent.findOne({ key: 'main' }),
      Vendor.find({
        approvalStatus: 'APPROVED',
        operationalStatus: 'ACTIVE',
        $or: [{ city: cityRx }, { serviceAreas: cityRx }, { serviceDistricts: cityRx }],
      })
        .select('-adminNotes -rejectionReason -documents -pendingReapprovalChanges')
        .populate('primaryCategoryId', 'name slug')
        .sort({ isFeatured: -1, 'rating.average': -1, createdAt: -1 })
        .limit(8),
      Vendor.find({
        approvalStatus: 'APPROVED',
        operationalStatus: 'ACTIVE',
        isFeatured: true,
      })
        .select('-adminNotes -rejectionReason -documents -pendingReapprovalChanges')
        .populate('primaryCategoryId', 'name slug')
        .sort({ 'rating.average': -1, createdAt: -1 })
        .limit(8),
      Vendor.find({
        approvalStatus: 'APPROVED',
        operationalStatus: 'ACTIVE',
        'rating.totalReviews': { $gte: 1 },
      })
        .select('-adminNotes -rejectionReason -documents -pendingReapprovalChanges')
        .populate('primaryCategoryId', 'name slug')
        .sort({ 'rating.average': -1, 'rating.totalReviews': -1 })
        .limit(8),
      Vendor.find({
        approvalStatus: 'APPROVED',
        operationalStatus: 'ACTIVE',
      })
        .select('-adminNotes -rejectionReason -documents -pendingReapprovalChanges')
        .populate('primaryCategoryId', 'name slug')
        .sort({ approvedAt: -1, createdAt: -1 })
        .limit(8),
      VendorListing.find({
        approvalStatus: 'approved',
        isActive: true,
      })
        .populate('vendorId', 'businessName slug isVerified isDemo approvalStatus operationalStatus')
        .populate('categoryId', 'name slug')
        .sort({ isFeatured: -1, 'rating.average': -1, createdAt: -1 })
        .limit(12),
    ]);

    const approvedListings = featuredListings.filter(
      (l) => l.vendorId && l.vendorId.approvalStatus === 'APPROVED' && l.vendorId.operationalStatus === 'ACTIVE'
    );

    return res.status(200).json({
      success: true,
      banners,
      sections,
      stories,
      trendingEvents,
      collections,
      categories: mainCategories,
      weddingFunctions,
      locations,
      siteContent,
      popularNearOrai: popularNearCity,
      featuredVendors,
      topRatedVendors,
      recentlyAddedVendors,
      featuredListings: approvedListings,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: listCategoryHierarchy
 * Route: GET /api/vendor-categories
 * Method: GET
 * Description: Returns active vendor categories with optional hierarchical subcategory tree.
 * Access: Public
 * Request Body: None
 * URL Params: None
 * Query Params: level, featured, includeSubcategories (optional, default 'true')
 * Response: 200 with categories, allCategories, and nested tree array.
 */
export async function listCategoryHierarchy(req, res, next) {
  try {
    const { level, featured, includeSubcategories = 'true' } = req.query;
    const filter = { isActive: true };
    if (level) filter.level = Number(level);
    if (featured === 'true') filter.isFeatured = true;

    const categories = await VendorCategory.find(filter).sort({
      level: 1,
      displayOrder: 1,
      name: 1,
    });

    if (includeSubcategories === 'false') {
      return res.status(200).json({ success: true, categories });
    }

    const mainCategories = categories.filter((c) => Number(c.level || 1) === 1);
    const subByParent = new Map();
    for (const c of categories) {
      if (c.parentCategory) {
        const key = String(c.parentCategory);
        const list = subByParent.get(key) || [];
        list.push(c.toJSON());
        subByParent.set(key, list);
      }
    }

    const tree = mainCategories.map((m) => ({
      ...m.toJSON(),
      subcategories: subByParent.get(String(m._id)) || [],
    }));

    return res.status(200).json({
      success: true,
      categories: mainCategories,
      allCategories: categories,
      tree,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: listWeddingFunctions
 * Route: GET /api/wedding-functions
 * Method: GET
 * Description: Lists all active wedding functions sorted by displayOrder.
 * Access: Public
 * Request Body: None
 * URL Params: None
 * Query Params: None
 * Response: 200 with weddingFunctions array.
 */
export async function listWeddingFunctions(_req, res, next) {
  try {
    const functions = await WeddingFunction.find({ isActive: true }).sort({ displayOrder: 1 });
    return res.status(200).json({ success: true, weddingFunctions: functions });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: getVendorsByWeddingFunction
 * Route: GET /api/wedding-functions/:slug/vendors
 * Method: GET
 * Description: Lists approved active vendors and listings mapped to a given wedding function slug or ID.
 * Access: Public
 * Request Body: None
 * URL Params: slug (function slug or ObjectId)
 * Query Params: city, category (optional)
 * Response: 200 with weddingFunction, vendors, and listings arrays.
 */
export async function getVendorsByWeddingFunction(req, res, next) {
  try {
    const { slug } = req.params;
    const { city = '', category = '' } = req.query;

    const query = mongoose.Types.ObjectId.isValid(slug)
      ? { $or: [{ _id: slug }, { slug: String(slug).toLowerCase() }] }
      : { slug: String(slug).toLowerCase() };

    const fnDoc = await WeddingFunction.findOne(query);
    if (!fnDoc) return next(new ApiError(404, 'Wedding function not found.'));

    const mappings = await VendorFunctionMapping.find({
      functionId: fnDoc._id,
      isActive: true,
    }).select('vendorId listingId');

    const vendorIds = [...new Set(mappings.map((m) => String(m.vendorId)))];
    const vendorFilter = {
      _id: { $in: vendorIds },
      approvalStatus: 'APPROVED',
      operationalStatus: 'ACTIVE',
    };
    if (city) {
      const cityRx = new RegExp(String(city).trim(), 'i');
      vendorFilter.$or = [{ city: cityRx }, { serviceAreas: cityRx }, { serviceDistricts: cityRx }];
    }
    if (category) {
      const catRx = new RegExp(String(category).trim(), 'i');
      vendorFilter.$and = [{ $or: [{ vendorType: catRx }, { additionalCategories: catRx }] }];
    }

    const vendors = await Vendor.find(vendorFilter)
      .select('-adminNotes -rejectionReason -documents -pendingReapprovalChanges')
      .populate('primaryCategoryId', 'name slug')
      .sort({ isFeatured: -1, 'rating.average': -1 });

    const listingIds = mappings.map((m) => m.listingId).filter(Boolean);
    const listings = listingIds.length
      ? await VendorListing.find({
          _id: { $in: listingIds },
          vendorId: { $in: vendors.map((v) => v._id) },
          approvalStatus: 'approved',
          isActive: true,
        })
          .populate('vendorId', 'businessName slug city isVerified isDemo')
          .populate('categoryId', 'name slug')
      : [];

    return res.status(200).json({
      success: true,
      weddingFunction: fnDoc,
      vendors,
      listings,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: listLocations
 * Route: GET /api/locations
 * Method: GET
 * Description: Lists active service locations sorted by displayOrder and name.
 * Access: Public
 * Request Body: None
 * URL Params: None
 * Query Params: None
 * Response: 200 with locations array.
 */
export async function listLocations(_req, res, next) {
  try {
    const locations = await Location.find({ isActive: true }).sort({ displayOrder: 1, name: 1 });
    return res.status(200).json({ success: true, locations });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: listCollections
 * Route: GET /api/collections
 * Method: GET
 * Description: Lists active editorial collections, stories, and trending event collections.
 * Access: Public
 * Request Body: None
 * URL Params: None
 * Query Params: kind, categorySlug (optional)
 * Response: 200 with collections array.
 */
export async function listCollections(req, res, next) {
  try {
    const { kind = '', categorySlug = '' } = req.query;
    const filter = { isActive: true };
    if (kind) filter.kind = String(kind).toUpperCase();
    if (categorySlug) filter.categorySlug = String(categorySlug).toLowerCase();
    const collections = await EventCollection.find(filter).sort({ displayOrder: 1, createdAt: -1 });
    return res.status(200).json({ success: true, collections });
  } catch (error) {
    return next(error);
  }
}
