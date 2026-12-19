import mongoose from 'mongoose';
import ApiError from '../utils/ApiError.js';
import VendorCategory from '../models/VendorCategory.js';

const GROUP_ONLY_NAME_PATTERN = /(waiter|serving staff|hospitality staff|security|bouncer|housekeeping|cleaning|dhol|nagada|dance troupe|live band|music band|staffing)/i;

export async function resolveVendorCategories({
  vendorType = '',
  primaryCategoryId = null,
  subcategoryIds = [],
}) {
  let primaryCat = null;
  if (primaryCategoryId && mongoose.Types.ObjectId.isValid(primaryCategoryId)) {
    primaryCat = await VendorCategory.findById(primaryCategoryId);
  }
  if (!primaryCat && vendorType) {
    const clean = String(vendorType).trim();
    primaryCat = await VendorCategory.findOne({
      $or: [
        { slug: clean.toLowerCase() },
        { name: new RegExp(`^${clean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
      ],
    });
  }

  let resolvedSubIds = [];
  if (Array.isArray(subcategoryIds) && subcategoryIds.length > 0) {
    const validIds = subcategoryIds.filter((id) => mongoose.Types.ObjectId.isValid(id));
    if (validIds.length > 0) {
      const subDocs = await VendorCategory.find({ _id: { $in: validIds }, isActive: true });
      resolvedSubIds = subDocs.map((s) => s._id);
    }
  }

  const subDocs = resolvedSubIds.length
    ? await VendorCategory.find({ _id: { $in: resolvedSubIds } })
    : [];

  const isGroupOnly =
    Boolean(primaryCat?.isGroupOnly) ||
    subDocs.some((s) => s.isGroupOnly) ||
    GROUP_ONLY_NAME_PATTERN.test(String(vendorType || ''));

  const minTeamSize = Math.max(
    primaryCat?.minTeamSize || 1,
    ...subDocs.map((s) => s.minTeamSize || 1),
    isGroupOnly && /waiter|hospitality|security|housekeeping|troupe/i.test(`${vendorType} ${subDocs.map((s) => s.name).join(' ')}`)
      ? 4
      : isGroupOnly
      ? 2
      : 1
  );

  return {
    primaryCat,
    resolvedSubIds,
    subDocs,
    isGroupOnly,
    minTeamSize,
  };
}

export function enforceGroupOnlyRegistration({
  isGroupOnly,
  minTeamSize,
  teamSize,
  businessName,
  categorySpecificDetails = {},
  vendorType = '',
}) {
  if (!isGroupOnly) return;

  const totalStaff = Math.max(
    Number(teamSize) || 0,
    Number(categorySpecificDetails?.waiterCount) || 0,
    Number(categorySpecificDetails?.performersCount) || 0,
    Number(categorySpecificDetails?.maxTeamAvailability) || 0
  );

  if (totalStaff < minTeamSize) {
    throw new ApiError(
      400,
      `${vendorType || 'This category'} requires group/team registration with at least ${minTeamSize} team members. Individual waiter or solo staff profiles are not permitted.`
    );
  }

  if (!businessName || String(businessName).trim().length < 2) {
    throw new ApiError(400, 'Please enter your team, group, or company name.');
  }
}

export function computeVendorProfileCompletion(vendor, listingsCount = 0, servicesCount = 0) {
  let score = 0;
  if (vendor.businessName) score += 15;
  if (vendor.description && vendor.description.length >= 20) score += 15;
  if (vendor.profileImage) score += 10;
  if ((vendor.portfolio || []).length > 0) score += 15;
  if ((vendor.serviceAreas || []).length > 0) score += 10;
  if (vendor.pricing?.startingPrice) score += 10;
  if (listingsCount > 0 || servicesCount > 0) score += 15;
  if (vendor.primaryCategoryId) score += 10;
  return Math.min(100, score);
}
