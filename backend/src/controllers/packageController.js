import ApiError from '../utils/ApiError.js';
import Package from '../models/Package.js';
import { calculateCustomEstimate } from '../services/quotationService.js';
import mongoose from 'mongoose';

/**
 * Controller: listPackages
 * Route: GET /api/packages
 * Method: GET
 * Description: Lists active event packages filtered by optional tier and eventType.
 * Access: Public
 * Request Body: None
 * URL Params: None
 * Query Params: tier, eventType (optional)
 * Response: 200 with packages array sorted by indicativeBasePrice.
 */
export async function listPackages(req, res, next) {
  try {
    const { tier = '', eventType = '' } = req.query;
    const filter = { isActive: true };
    if (tier) filter.tier = String(tier).trim();
    if (eventType) filter.eventType = new RegExp(String(eventType).trim(), 'i');

    const packages = await Package.find(filter).sort({ indicativeBasePrice: 1 });
    return res.status(200).json({ success: true, packages });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: getPackageById
 * Route: GET /api/packages/:idOrSlug
 * Method: GET
 * Description: Fetches a single event package by MongoDB ObjectId or slug.
 * Access: Public
 * Request Body: None
 * URL Params: idOrSlug
 * Query Params: None
 * Response: 200 with package object (404 if not found).
 */
export async function getPackageById(req, res, next) {
  try {
    const { idOrSlug } = req.params;
    const query = mongoose.Types.ObjectId.isValid(idOrSlug)
      ? { $or: [{ _id: idOrSlug }, { slug: idOrSlug.toLowerCase() }] }
      : { slug: idOrSlug.toLowerCase() };
    const pkg = await Package.findOne(query);
    if (!pkg) return next(new ApiError(404, 'Package not found.'));
    return res.status(200).json({ success: true, package: pkg });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: createPackage
 * Route: POST /api/packages
 * Method: POST
 * Description: Creates a new event package in the catalog.
 * Access: Admin
 * Request Body: Package schema fields
 * URL Params: None
 * Query Params: None
 * Response: 201 with created package object.
 */
export async function createPackage(req, res, next) {
  try {
    const { name } = req.body || {};
    if (!name || String(name).trim().length < 2) {
      return next(new ApiError(400, 'Package name is required.'));
    }
    const pkg = await Package.create(req.body);
    return res.status(201).json({ success: true, package: pkg });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: updatePackage
 * Route: PATCH /api/packages/:id
 * Method: PATCH
 * Description: Updates an existing event package by ID.
 * Access: Admin
 * Request Body: Partial Package schema fields
 * URL Params: id
 * Query Params: None
 * Response: 200 with updated package object (404 if not found).
 */
export async function updatePackage(req, res, next) {
  try {
    const pkg = await Package.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true });
    if (!pkg) return next(new ApiError(404, 'Package not found.'));
    return res.status(200).json({ success: true, package: pkg });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: computeCustomPackageEstimate
 * Route: POST /api/packages/custom-estimate
 * Method: POST
 * Description: Computes a server-side indicative cost estimate for a custom event configuration.
 * Access: Public
 * Request Body: Custom builder configuration (guestCount, numberOfFunctions, selected services, etc.)
 * URL Params: None
 * Query Params: None
 * Response: 200 with computed estimate breakdown.
 */
export async function computeCustomPackageEstimate(req, res, next) {
  try {
    const estimate = calculateCustomEstimate(req.body || {});
    return res.status(200).json({
      success: true,
      estimate,
    });
  } catch (error) {
    return next(error);
  }
}
