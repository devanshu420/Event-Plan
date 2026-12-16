import ApiError from '../utils/ApiError.js';
import Package from '../models/Package.js';
import { calculateCustomEstimate } from '../services/quotationService.js';
import mongoose from 'mongoose';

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

export async function createPackage(req, res, next) {
  try {
    const pkg = await Package.create(req.body);
    return res.status(201).json({ success: true, package: pkg });
  } catch (error) {
    return next(error);
  }
}

export async function updatePackage(req, res, next) {
  try {
    const pkg = await Package.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true });
    if (!pkg) return next(new ApiError(404, 'Package not found.'));
    return res.status(200).json({ success: true, package: pkg });
  } catch (error) {
    return next(error);
  }
}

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
