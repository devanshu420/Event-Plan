import ApiError from '../utils/ApiError.js';
import Vendor from '../models/Vendor.js';

export function authorize(...allowedRoles) {
  const normalizedAllowed = allowedRoles.map((r) => String(r).toUpperCase());
  return (req, _res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication is required.'));
    }
    const userRole = String(req.user.role || '').toUpperCase();
    if (!normalizedAllowed.includes(userRole)) {
      return next(
        new ApiError(403, 'You do not have permission to perform this action.')
      );
    }
    return next();
  };
}

export function requireEmailVerified(req, _res, next) {
  if (!req.user) {
    return next(new ApiError(401, 'Authentication is required.'));
  }
  if (!req.user.isEmailVerified) {
    return next(
      new ApiError(403, 'Please verify your email address before performing this action.')
    );
  }
  return next();
}

export async function attachVendorProfile(req, _res, next) {
  try {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication is required.'));
    }
    const vendor = await Vendor.findOne({ userId: req.user.id });
    if (!vendor) {
      return next(new ApiError(404, 'Vendor profile not found for this account.'));
    }
    req.vendor = vendor;
    return next();
  } catch (error) {
    return next(error);
  }
}

export default authorize;
