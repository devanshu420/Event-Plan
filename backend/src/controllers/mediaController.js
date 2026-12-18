import ApiError from '../utils/ApiError.js';
import MediaAsset from '../models/MediaAsset.js';
import { isSafeMediaUrl } from '../utils/sanitize.js';
import {
  computeSha256,
  deleteFileFromImageKit,
  getClientUploadAuthParams,
  isValidImageKitAssetUrl,
  resolveImageKitFolder,
  sanitizeFileName,
  uploadBufferToImageKit,
  validateImageMetadata,
} from '../services/imagekitService.js';
import { isImageKitConfigured } from '../config/imagekit.js';

function decodeBase64Image(rawInput, fallbackMime = 'image/jpeg') {
  const str = String(rawInput || '').trim();
  if (!str) {
    throw new ApiError(400, 'Image payload is required.');
  }

  let mimeType = fallbackMime;
  let base64Body = str;
  const dataUrlMatch = str.match(/^data:([^;]+);base64,(.+)$/);
  if (dataUrlMatch) {
    mimeType = dataUrlMatch[1].toLowerCase();
    base64Body = dataUrlMatch[2];
  }

  const buffer = Buffer.from(base64Body, 'base64');
  if (!buffer || buffer.length === 0) {
    throw new ApiError(400, 'Invalid base64 image content.');
  }

  return { buffer, mimeType };
}

async function cleanupReplacedAsset(replaceFileId, user) {
  if (!replaceFileId || typeof replaceFileId !== 'string') return;
  const existing = await MediaAsset.findOne({ imagekitFileId: replaceFileId.trim() });
  if (
    existing &&
    String(existing.ownerId) !== String(user.id) &&
    user.role !== 'ADMIN'
  ) {
    return;
  }
  await deleteFileFromImageKit(replaceFileId.trim());
  if (existing) {
    await MediaAsset.deleteOne({ _id: existing._id });
  }
}

export async function prepareMediaUpload(req, res, next) {
  try {
    const {
      fileName = 'image.jpg',
      mimeType,
      sizeBytes,
      folder = 'general',
      checksum = '',
    } = req.body || {};

    validateImageMetadata({ mimeType, sizeBytes, folder });

    if (checksum && typeof checksum === 'string') {
      const existing = await MediaAsset.findOne({
        ownerId: req.user.id,
        checksum: checksum.trim(),
        imagekitFileId: { $ne: null },
      });
      if (existing) {
        return res.status(200).json({
          success: true,
          duplicate: true,
          asset: existing.toJSON(),
          url: existing.url,
          fileId: existing.imagekitFileId,
        });
      }
    }

    const auth = getClientUploadAuthParams();
    return res.status(200).json({
      success: true,
      duplicate: false,
      auth,
      folder: resolveImageKitFolder(folder),
      fileName: sanitizeFileName(fileName),
    });
  } catch (error) {
    return next(error);
  }
}

export async function registerUploadedMedia(req, res, next) {
  try {
    const {
      url,
      fileId,
      filePath = '',
      name = '',
      mimeType = '',
      sizeBytes = 0,
      checksum = null,
      folder = 'general',
      category = 'General',
      title = '',
      vendorId = null,
      eventId = null,
      replaceFileId = null,
      isPublic = false,
    } = req.body || {};

    if (!url || !isSafeMediaUrl(url)) {
      return next(new ApiError(400, 'A valid uploaded image URL is required.'));
    }
    if (isImageKitConfigured() && !isValidImageKitAssetUrl(url)) {
      return next(new ApiError(400, 'Uploaded image URL does not match the configured ImageKit endpoint.'));
    }

    const asset = await MediaAsset.create({
      ownerId: req.user.id,
      vendorId: vendorId || null,
      eventId: eventId || null,
      assetType: 'IMAGE',
      category: String(category || folder || 'General').trim(),
      title: String(title || name || '').trim().slice(0, 140),
      url: String(url).trim(),
      imagekitFileId: fileId ? String(fileId).trim() : null,
      imagekitFilePath: String(filePath || '').trim(),
      checksum: checksum ? String(checksum).trim() : null,
      mimeType: String(mimeType || '').trim(),
      sizeBytes: Number(sizeBytes) || 0,
      thumbnailUrl: String(url).trim(),
      isPublic: Boolean(isPublic),
      isVerified: req.user.role === 'ADMIN',
    });

    if (replaceFileId && replaceFileId !== asset.imagekitFileId) {
      await cleanupReplacedAsset(replaceFileId, req.user);
    }

    return res.status(201).json({
      success: true,
      asset: asset.toJSON(),
      url: asset.url,
      fileId: asset.imagekitFileId,
    });
  } catch (error) {
    return next(error);
  }
}

export async function uploadMediaDirect(req, res, next) {
  try {
    const {
      fileBase64,
      fileName = `utsava-${Date.now()}.jpg`,
      mimeType: bodyMime,
      folder = 'general',
      category = 'General',
      title = '',
      checksum: providedChecksum,
      vendorId = null,
      eventId = null,
      replaceFileId = null,
      isPublic = false,
      tags = [],
    } = req.body || {};

    const { buffer, mimeType } = decodeBase64Image(fileBase64, bodyMime || 'image/jpeg');
    validateImageMetadata({ mimeType, sizeBytes: buffer.length, folder });

    const checksum = providedChecksum ? String(providedChecksum).trim() : computeSha256(buffer);
    const existing = await MediaAsset.findOne({
      ownerId: req.user.id,
      checksum,
      imagekitFileId: { $ne: null },
    });

    if (existing) {
      return res.status(200).json({
        success: true,
        duplicate: true,
        asset: existing.toJSON(),
        url: existing.url,
        fileId: existing.imagekitFileId,
      });
    }

    const uploaded = await uploadBufferToImageKit({
      buffer,
      fileName,
      mimeType,
      folder,
      tags,
    });

    const asset = await MediaAsset.create({
      ownerId: req.user.id,
      vendorId: vendorId || null,
      eventId: eventId || null,
      assetType: 'IMAGE',
      category: String(category || folder || 'General').trim(),
      title: String(title || uploaded.name || '').trim().slice(0, 140),
      url: uploaded.url,
      imagekitFileId: uploaded.fileId,
      imagekitFilePath: uploaded.filePath,
      checksum,
      mimeType,
      sizeBytes: buffer.length,
      thumbnailUrl: uploaded.thumbnailUrl,
      isPublic: Boolean(isPublic),
      isVerified: req.user.role === 'ADMIN',
    });

    if (replaceFileId && replaceFileId !== uploaded.fileId) {
      await cleanupReplacedAsset(replaceFileId, req.user);
    }

    return res.status(201).json({
      success: true,
      duplicate: false,
      asset: asset.toJSON(),
      url: asset.url,
      fileId: asset.imagekitFileId,
    });
  } catch (error) {
    return next(error);
  }
}

export async function listMyMedia(req, res, next) {
  try {
    const assets = await MediaAsset.find({ ownerId: req.user.id })
      .sort({ createdAt: -1 })
      .limit(100);
    return res.status(200).json({ success: true, assets });
  } catch (error) {
    return next(error);
  }
}

export async function deleteMediaAsset(req, res, next) {
  try {
    const { fileId } = req.params;
    const asset = await MediaAsset.findOne({
      $or: [
        { imagekitFileId: fileId },
        ...(fileId.match(/^[0-9a-fA-F]{24}$/) ? [{ _id: fileId }] : []),
      ],
    });

    if (!asset) {
      return next(new ApiError(404, 'Media asset not found.'));
    }

    const isOwner = asset.ownerId && String(asset.ownerId) === String(req.user.id);
    if (!isOwner && req.user.role !== 'ADMIN') {
      return next(new ApiError(403, 'You do not have permission to delete this media asset.'));
    }

    if (asset.imagekitFileId) {
      await deleteFileFromImageKit(asset.imagekitFileId);
    }
    await MediaAsset.deleteOne({ _id: asset._id });

    return res.status(200).json({
      success: true,
      message: 'Media asset deleted.',
    });
  } catch (error) {
    return next(error);
  }
}
