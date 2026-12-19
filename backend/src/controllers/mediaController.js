import ApiError from '../utils/ApiError.js';
import MediaAsset from '../models/MediaAsset.js';
import Vendor from '../models/Vendor.js';
import { isSafeMediaUrl } from '../utils/sanitize.js';
import {
  computeSha256,
  deleteFileFromImageKit,
  generateDynamicFileName,
  getClientUploadAuthParams,
  isValidImageKitAssetUrl,
  resolveImageKitFolder,
  uploadBufferToImageKit,
  validateImageMetadata,
} from '../services/imagekitService.js';
import { isImageKitConfigured } from '../config/imagekit.js';
import logger from '../utils/logger.js';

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

async function resolveUploadContext(req, body = {}) {
  let vendor = null;
  if (body.vendorId) {
    vendor = await Vendor.findById(body.vendorId).select('_id userId businessName');
  } else if (req.user.role === 'VENDOR') {
    vendor = await Vendor.findOne({ userId: req.user.id }).select('_id userId businessName');
  }

  const folder = body.folder || 'general';
  const purpose = body.purpose || folder || 'general';
  const resolvedFolder = resolveImageKitFolder({
    folder,
    purpose,
    ownerId: req.user.id,
    vendorId: vendor?._id || body.vendorId || '',
    eventId: body.eventId || '',
    categoryId: body.categoryId || '',
    collectionId: body.collectionId || '',
  });

  const ownerType =
    req.user.role === 'ADMIN' && ['banners', 'categories', 'collections', 'admin'].includes(String(folder).toLowerCase())
      ? 'Admin'
      : body.eventId
      ? 'Event'
      : vendor
      ? 'Vendor'
      : 'User';

  const generatedName = generateDynamicFileName({
    uploaderName: req.user.name,
    businessName: vendor?.businessName || '',
    purpose,
    originalName: body.fileName || body.originalName || 'image.jpg',
    mimeType: body.mimeType || 'image/jpeg',
  });

  return { vendor, resolvedFolder, ownerType, generatedName, purpose };
}

async function cleanupReplacedAsset(replaceFileId, user) {
  if (!replaceFileId || typeof replaceFileId !== 'string') return;
  const existing = await MediaAsset.findOne({ imagekitFileId: replaceFileId.trim() });
  if (
    existing &&
    String(existing.ownerId) !== String(user.id) &&
    String(existing.uploadedBy) !== String(user.id) &&
    user.role !== 'ADMIN'
  ) {
    return;
  }
  await deleteFileFromImageKit(replaceFileId.trim());
  if (existing) {
    await MediaAsset.deleteOne({ _id: existing._id });
  }
}

/**
 * Controller: prepareMediaUpload
 * Route: POST /api/media/prepare
 * Method: POST
 * Description: Validates upload metadata, deduplicates by checksum, and returns signed ImageKit client upload authorization parameters.
 * Access: Private (Authenticated)
 * Request Body: fileName, mimeType, sizeBytes, folder, checksum (optional), purpose, vendorId, eventId
 * URL Params: None
 * Query Params: None
 * Response: 200 with duplicate flag and ImageKit auth/folder/fileName parameters (or existing asset if duplicate).
 */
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

    const ctx = await resolveUploadContext(req, { ...req.body, fileName });
    const auth = getClientUploadAuthParams();

    return res.status(200).json({
      success: true,
      duplicate: false,
      auth,
      folder: ctx.resolvedFolder,
      fileName: ctx.generatedName,
      originalName: fileName,
      purpose: ctx.purpose,
      ownerType: ctx.ownerType,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: registerUploadedMedia
 * Route: POST /api/media/register
 * Method: POST
 * Description: Registers an asset previously uploaded directly to ImageKit in MongoDB and cleans up any replaced asset.
 * Access: Private (Authenticated)
 * Request Body: url, fileId, filePath, name, originalName, mimeType, sizeBytes, width, height, checksum, folder, purpose, category, title, vendorId, eventId, replaceFileId, isPublic, metadata
 * URL Params: None
 * Query Params: None
 * Response: 201 with registered asset, url, and fileId.
 */
export async function registerUploadedMedia(req, res, next) {
  try {
    const {
      url,
      fileId,
      filePath = '',
      name = '',
      originalName = '',
      mimeType = '',
      sizeBytes = 0,
      width = null,
      height = null,
      checksum = null,
      folder = 'general',
      purpose = '',
      category = 'General',
      title = '',
      vendorId = null,
      eventId = null,
      replaceFileId = null,
      isPublic = false,
      metadata = {},
    } = req.body || {};

    if (!url || !isSafeMediaUrl(url)) {
      return next(new ApiError(400, 'A valid uploaded image URL is required.'));
    }
    if (isImageKitConfigured() && !isValidImageKitAssetUrl(url)) {
      return next(new ApiError(400, 'Uploaded image URL does not match the configured ImageKit endpoint.'));
    }

    const ctx = await resolveUploadContext(req, { ...req.body, fileName: name || originalName || 'image.jpg' });

    const asset = await MediaAsset.create({
      ownerId: req.user.id,
      ownerType: ctx.ownerType,
      vendorId: ctx.vendor?._id || vendorId || null,
      eventId: eventId || null,
      assetType: 'IMAGE',
      category: String(category || folder || 'General').trim(),
      title: String(title || originalName || name || '').trim().slice(0, 140),
      fileName: String(name || ctx.generatedName).trim(),
      originalName: String(originalName || name || '').trim(),
      url: String(url).trim(),
      imagekitFileId: fileId ? String(fileId).trim() : null,
      imagekitFilePath: String(filePath || '').trim(),
      folder: ctx.resolvedFolder,
      purpose: String(purpose || ctx.purpose || 'general').trim(),
      checksum: checksum ? String(checksum).trim() : null,
      mimeType: String(mimeType || '').trim(),
      sizeBytes: Number(sizeBytes) || 0,
      width: width ? Number(width) : null,
      height: height ? Number(height) : null,
      thumbnailUrl: String(url).trim(),
      uploadedBy: req.user.id,
      uploaderName: req.user.name,
      metadata: metadata && typeof metadata === 'object' ? metadata : {},
      isPublic: Boolean(isPublic),
      isVerified: req.user.role === 'ADMIN',
    });

    if (replaceFileId && replaceFileId !== asset.imagekitFileId) {
      await cleanupReplacedAsset(replaceFileId, req.user);
    }

    logger.info('UPLOAD', 'Media asset registered successfully', {
      assetId: String(asset._id),
      fileId: asset.imagekitFileId,
      folder: ctx.resolvedFolder,
      userId: req.user.id,
      requestId: req.requestId,
    });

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

/**
 * Controller: uploadMediaDirect
 * Route: POST /api/media/upload
 * Method: POST
 * Description: Decodes a base64 image payload, validates metadata, deduplicates by SHA-256 checksum, uploads directly to ImageKit, and persists MediaAsset metadata.
 * Access: Private (Authenticated)
 * Request Body: fileBase64, fileName, mimeType, folder, purpose, category, title, checksum, vendorId, eventId, replaceFileId, isPublic, tags, metadata
 * URL Params: None
 * Query Params: None
 * Response: 201 with uploaded asset, url, and fileId (200 with duplicate: true if already uploaded).
 */
export async function uploadMediaDirect(req, res, next) {
  try {
    const {
      fileBase64,
      fileName = `utsava-${Date.now()}.jpg`,
      mimeType: bodyMime,
      folder = 'general',
      purpose = '',
      category = 'General',
      title = '',
      checksum: providedChecksum,
      vendorId = null,
      eventId = null,
      replaceFileId = null,
      isPublic = false,
      tags = [],
      metadata = {},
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

    const ctx = await resolveUploadContext(req, { ...req.body, fileName, mimeType });

    const uploaded = await uploadBufferToImageKit({
      buffer,
      fileName: ctx.generatedName,
      mimeType,
      folder: ctx.resolvedFolder,
      tags,
    });

    const asset = await MediaAsset.create({
      ownerId: req.user.id,
      ownerType: ctx.ownerType,
      vendorId: ctx.vendor?._id || vendorId || null,
      eventId: eventId || null,
      assetType: 'IMAGE',
      category: String(category || folder || 'General').trim(),
      title: String(title || fileName || uploaded.name || '').trim().slice(0, 140),
      fileName: uploaded.name,
      originalName: String(fileName || '').trim(),
      url: uploaded.url,
      imagekitFileId: uploaded.fileId,
      imagekitFilePath: uploaded.filePath,
      folder: ctx.resolvedFolder,
      purpose: String(purpose || ctx.purpose || 'general').trim(),
      checksum,
      mimeType,
      sizeBytes: buffer.length,
      width: uploaded.width,
      height: uploaded.height,
      thumbnailUrl: uploaded.thumbnailUrl,
      uploadedBy: req.user.id,
      uploaderName: req.user.name,
      metadata: metadata && typeof metadata === 'object' ? metadata : {},
      isPublic: Boolean(isPublic),
      isVerified: req.user.role === 'ADMIN',
    });

    if (replaceFileId && replaceFileId !== uploaded.fileId) {
      await cleanupReplacedAsset(replaceFileId, req.user);
    }

    logger.info('UPLOAD', 'File upload successful', {
      assetId: String(asset._id),
      fileId: asset.imagekitFileId,
      folder: ctx.resolvedFolder,
      sizeBytes: buffer.length,
      userId: req.user.id,
      requestId: req.requestId,
    });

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

/**
 * Controller: listMyMedia
 * Route: GET /api/media/my
 * Method: GET
 * Description: Lists up to 100 media assets owned or uploaded by the authenticated user.
 * Access: Private (Authenticated)
 * Request Body: None
 * URL Params: None
 * Query Params: None
 * Response: 200 with assets array sorted newest first.
 */
export async function listMyMedia(req, res, next) {
  try {
    const assets = await MediaAsset.find({
      $or: [{ ownerId: req.user.id }, { uploadedBy: req.user.id }],
    })
      .sort({ createdAt: -1 })
      .limit(100);
    return res.status(200).json({ success: true, assets });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: deleteMediaAsset
 * Route: DELETE /api/media/:fileId
 * Method: DELETE
 * Description: Deletes a media asset owned by the requester (or Admin) from ImageKit and MongoDB.
 * Access: Private (Owner or Admin)
 * Request Body: None
 * URL Params: fileId (ImageKit fileId or MongoDB ObjectId)
 * Query Params: None
 * Response: 200 with deletion confirmation message.
 */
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

    const isOwner =
      (asset.ownerId && String(asset.ownerId) === String(req.user.id)) ||
      (asset.uploadedBy && String(asset.uploadedBy) === String(req.user.id));
    if (!isOwner && req.user.role !== 'ADMIN') {
      return next(new ApiError(403, 'You do not have permission to delete this media asset.'));
    }

    if (asset.imagekitFileId) {
      await deleteFileFromImageKit(asset.imagekitFileId);
    }
    await MediaAsset.deleteOne({ _id: asset._id });

    logger.info('UPLOAD', 'Media asset deleted', {
      fileId: asset.imagekitFileId || fileId,
      userId: req.user.id,
      requestId: req.requestId,
    });

    return res.status(200).json({
      success: true,
      message: 'Media asset deleted.',
    });
  } catch (error) {
    return next(error);
  }
}
