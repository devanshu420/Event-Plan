import ApiError from '../utils/ApiError.js';
import User from '../models/User.js';
import CustomerProfile from '../models/CustomerProfile.js';
import MediaAsset from '../models/MediaAsset.js';
import { isSafeMediaUrl, isValidPhone, normalizePhone } from '../utils/sanitize.js';
import { deleteFileFromImageKit } from '../services/imagekitService.js';

export async function getProfile(req, res, next) {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return next(new ApiError(404, 'Profile not found.'));
    }
    const customerProfile =
      user.role === 'CUSTOMER' ? await CustomerProfile.findOne({ userId: user._id }) : null;

    return res.status(200).json({
      success: true,
      user: user.toJSON(),
      customerProfile,
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateProfile(req, res, next) {
  try {
    const { name, phone, city, addresses, dietaryPreferences, notes } = req.body || {};
    const user = await User.findById(req.user.id);
    if (!user) {
      return next(new ApiError(404, 'Profile not found.'));
    }

    if (name !== undefined) {
      if (typeof name !== 'string' || name.trim().length < 2) {
        return next(new ApiError(400, 'Name must be at least 2 characters.'));
      }
      user.name = name.trim().slice(0, 100);
    }

    if (phone !== undefined) {
      const cleanPhone = normalizePhone(phone);
      if (!isValidPhone(cleanPhone)) {
        return next(new ApiError(400, 'Please enter a valid mobile number with country code.'));
      }
      if (cleanPhone !== user.phone) {
        const conflict = await User.findOne({ phone: cleanPhone, _id: { $ne: user._id } });
        if (conflict) {
          return next(new ApiError(409, 'This mobile number is already linked to another account.'));
        }
        user.phone = cleanPhone;
        // Changing mobile number resets verification until verified via WhatsApp OTP login
        user.isMobileVerified = false;
        user.mobileVerifiedAt = null;
      }
    }

    if (city !== undefined) {
      if (typeof city !== 'string' || city.trim().length < 2) {
        return next(new ApiError(400, 'Please enter a valid city name.'));
      }
      user.city = city.trim().slice(0, 80);
    }

    await user.save();

    let customerProfile = null;
    if (user.role === 'CUSTOMER') {
      const cpUpdates = {};
      if (city !== undefined) cpUpdates.preferredCity = user.city;
      if (Array.isArray(addresses)) cpUpdates.addresses = addresses.slice(0, 10);
      if (Array.isArray(dietaryPreferences)) {
        cpUpdates.dietaryPreferences = dietaryPreferences.slice(0, 15);
      }
      if (typeof notes === 'string') cpUpdates.notes = notes.slice(0, 1000);

      customerProfile = await CustomerProfile.findOneAndUpdate(
        { userId: user._id },
        { $set: cpUpdates },
        { upsert: true, new: true }
      );
    }

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      user: user.toJSON(),
      customerProfile,
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateProfileImage(req, res, next) {
  try {
    const { profileImage, profileImageFileId = '' } = req.body || {};
    if (profileImage && !isSafeMediaUrl(profileImage)) {
      return next(new ApiError(400, 'Please provide a valid HTTP(S) or local image URL.'));
    }

    const existingUser = await User.findById(req.user.id);
    if (!existingUser) {
      return next(new ApiError(404, 'Profile not found.'));
    }

    const previousFileId = existingUser.profileImageFileId || '';
    const nextUrl = typeof profileImage === 'string' ? profileImage.trim() : '';
    const nextFileId = typeof profileImageFileId === 'string' ? profileImageFileId.trim() : '';

    existingUser.profileImage = nextUrl;
    existingUser.profileImageFileId = nextUrl ? nextFileId : '';
    await existingUser.save();

    if (previousFileId && previousFileId !== existingUser.profileImageFileId) {
      deleteFileFromImageKit(previousFileId).catch(() => {});
      MediaAsset.deleteOne({ imagekitFileId: previousFileId, ownerId: existingUser._id }).catch(() => {});
    }

    return res.status(200).json({
      success: true,
      message: nextUrl ? 'Profile photo updated.' : 'Profile photo removed.',
      user: existingUser.toJSON(),
    });
  } catch (error) {
    return next(error);
  }
}
