import ApiError from '../utils/ApiError.js';
import Venue from '../models/Venue.js';
import Menu from '../models/Menu.js';
import Vendor from '../models/Vendor.js';
import VendorService from '../models/VendorService.js';
import MediaAsset from '../models/MediaAsset.js';
import SiteContent from '../models/SiteContent.js';
import mongoose from 'mongoose';

export async function listVenues(req, res, next) {
  try {
    const {
      q = '',
      city = '',
      location = '',
      venueType = '',
      minCapacity,
      maxCapacity,
      indoorOutdoor = '',
      hasParking,
      hasRooms,
      hasPowerBackup,
      isAccessible,
      maxPrice,
      page = 1,
      limit = 18,
    } = req.query;

    const filter = { isActive: true };
    if (city) filter.city = new RegExp(String(city).trim(), 'i');
    if (location) filter.location = new RegExp(String(location).trim(), 'i');
    if (venueType) filter.venueType = String(venueType).trim();
    if (indoorOutdoor && ['INDOOR', 'OUTDOOR', 'BOTH'].includes(indoorOutdoor)) {
      filter.indoorOutdoor = indoorOutdoor;
    }
    if (minCapacity) filter.capacityMax = { $gte: Number(minCapacity) };
    if (maxCapacity) filter.capacityMin = { $lte: Number(maxCapacity) };
    if (hasParking === 'true') filter.parkingCapacity = { $gt: 0 };
    if (hasRooms === 'true') filter.roomsCount = { $gt: 0 };
    if (hasPowerBackup === 'true') filter.hasPowerBackup = true;
    if (isAccessible === 'true') filter.isAccessible = true;
    if (maxPrice) filter.indicativePrice = { $lte: Number(maxPrice) };
    if (q && String(q).trim()) {
      const rx = new RegExp(String(q).trim(), 'i');
      filter.$or = [{ name: rx }, { location: rx }, { city: rx }, { description: rx }, { facilities: rx }];
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(50, Math.max(1, Number(limit) || 18));
    const [venues, total] = await Promise.all([
      Venue.find(filter)
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      Venue.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      venues,
      pagination: { page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) || 1 },
    });
  } catch (error) {
    return next(error);
  }
}

export async function getVenueById(req, res, next) {
  try {
    const { idOrSlug } = req.params;
    const query = mongoose.Types.ObjectId.isValid(idOrSlug)
      ? { $or: [{ _id: idOrSlug }, { slug: idOrSlug.toLowerCase() }] }
      : { slug: idOrSlug.toLowerCase() };
    const venue = await Venue.findOne(query);
    if (!venue) return next(new ApiError(404, 'Venue not found.'));
    return res.status(200).json({ success: true, venue });
  } catch (error) {
    return next(error);
  }
}

export async function createVenue(req, res, next) {
  try {
    const venue = await Venue.create(req.body);
    return res.status(201).json({ success: true, venue });
  } catch (error) {
    return next(error);
  }
}

export async function updateVenue(req, res, next) {
  try {
    const venue = await Venue.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true });
    if (!venue) return next(new ApiError(404, 'Venue not found.'));
    return res.status(200).json({ success: true, venue });
  } catch (error) {
    return next(error);
  }
}

export async function listMenus(req, res, next) {
  try {
    const { q = '', cuisineType = '', dietary = '', allergyHandling, minDishes, hasLiveCounters } = req.query;
    const filter = { isActive: true };
    if (cuisineType) filter.cuisineType = new RegExp(String(cuisineType).trim(), 'i');
    if (dietary) filter.dietaryTags = String(dietary).toUpperCase();
    if (allergyHandling === 'true') filter.allergyHandling = true;
    if (minDishes) filter.dishCount = { $gte: Number(minDishes) };
    if (hasLiveCounters === 'true') filter['liveCounters.0'] = { $exists: true };
    if (q && String(q).trim()) {
      const rx = new RegExp(String(q).trim(), 'i');
      filter.$or = [{ name: rx }, { cuisineType: rx }, { description: rx }];
    }

    const menus = await Menu.find(filter).sort({ createdAt: -1 });
    return res.status(200).json({ success: true, menus });
  } catch (error) {
    return next(error);
  }
}

export async function createMenu(req, res, next) {
  try {
    const menu = await Menu.create(req.body);
    return res.status(201).json({ success: true, menu });
  } catch (error) {
    return next(error);
  }
}

export async function listPublicServices(req, res, next) {
  try {
    const { q = '', category = '', city = '', maxPrice } = req.query;
    const approvedVendors = await Vendor.find({
      approvalStatus: 'APPROVED',
      operationalStatus: 'ACTIVE',
      ...(city ? { $or: [{ city: new RegExp(city, 'i') }, { serviceAreas: new RegExp(city, 'i') }] } : {}),
    }).select('_id businessName slug city vendorType isVerified isDemo');

    const vendorMap = new Map(approvedVendors.map((v) => [String(v._id), v]));
    const filter = {
      isActive: true,
      vendorId: { $in: approvedVendors.map((v) => v._id) },
    };
    if (category) filter.category = new RegExp(String(category).trim(), 'i');
    if (maxPrice) filter.unitPrice = { $lte: Number(maxPrice) };
    if (q && String(q).trim()) {
      const rx = new RegExp(String(q).trim(), 'i');
      filter.$or = [{ title: rx }, { description: rx }, { category: rx }];
    }

    const services = await VendorService.find(filter).sort({ createdAt: -1 }).limit(60);
    const enriched = services.map((s) => ({
      ...s.toJSON(),
      vendor: vendorMap.get(String(s.vendorId)) || null,
    }));

    return res.status(200).json({ success: true, services: enriched });
  } catch (error) {
    return next(error);
  }
}

export async function listPublicMedia(req, res, next) {
  try {
    const { category = '', assetType = '' } = req.query;
    const filter = { isPublic: true };
    if (category) filter.category = new RegExp(String(category).trim(), 'i');
    if (assetType) filter.assetType = String(assetType).toUpperCase();
    const assets = await MediaAsset.find(filter).sort({ createdAt: -1 }).limit(80);
    return res.status(200).json({ success: true, assets });
  } catch (error) {
    return next(error);
  }
}

export async function getPublicSiteContent(_req, res, next) {
  try {
    const content = await SiteContent.findOne({ key: 'main' });
    return res.status(200).json({ success: true, content });
  } catch (error) {
    return next(error);
  }
}
