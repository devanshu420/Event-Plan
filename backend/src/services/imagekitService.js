import crypto from 'crypto';
import { toFile } from '@imagekit/nodejs';
import ApiError from '../utils/ApiError.js';
import { getImageKitClient, getImageKitConfig } from '../config/imagekit.js';
import logger, { formatErrorDetails } from '../utils/logger.js';

export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/gif',
]);

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB default
export const MAX_PORTFOLIO_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB

const VENDOR_PURPOSES = new Set([
  'venue',
  'catering',
  'decoration',
  'lighting',
  'photography',
  'accommodation',
  'portfolio',
  'documents',
  'services',
  'packages',
  'profile',
]);

function slugPart(value, fallback = 'utsava') {
  const cleaned = String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 36);
  return cleaned || fallback;
}

function getExtensionFromFilenameOrMime(fileName = '', mimeType = 'image/jpeg') {
  const match = String(fileName || '').match(/\.([a-zA-Z0-9]{2,5})$/);
  if (match) {
    const ext = match[1].toLowerCase();
    if (['jpg', 'jpeg', 'png', 'webp', 'avif', 'gif'].includes(ext)) return ext;
  }
  const mimeMap = {
    'image/jpeg': 'jpg',
    'image/jpg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/avif': 'avif',
    'image/gif': 'gif',
  };
  return mimeMap[String(mimeType || '').toLowerCase()] || 'jpg';
}

/**
 * Generates dynamic, collision-free filenames:
 * <uploader-or-business>-<purpose>-<YYYYMMDD>-<HHMMSS>-<4hex>.<ext>
 */
export function generateDynamicFileName({
  uploaderName = 'utsava',
  businessName = '',
  purpose = 'media',
  originalName = 'image.jpg',
  mimeType = 'image/jpeg',
} = {}) {
  const actor = slugPart(businessName || uploaderName, 'utsava');
  const purposeSlug = slugPart(purpose, 'media');
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const datePart = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`;
  const timePart = `${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  const uid = crypto.randomBytes(2).toString('hex');
  const ext = getExtensionFromFilenameOrMime(originalName, mimeType);
  return `${actor}-${purposeSlug}-${datePart}-${timePart}-${uid}.${ext}`;
}

/**
 * Resolves the structured Utsava ImageKit folder hierarchy:
 * - Utsava/users/{userId}/profile
 * - Utsava/vendors/{vendorId}/{purpose}
 * - Utsava/events/{eventId}/{cover|gallery}
 * - Utsava/categories/{categoryId}
 * - Utsava/collections/{collectionId}
 * - Utsava/banners
 * - Utsava/admin
 */
export function resolveImageKitFolder({
  folder = 'general',
  purpose = '',
  ownerId = '',
  vendorId = '',
  eventId = '',
  categoryId = '',
  collectionId = '',
} = {}) {
  const f = String(folder || 'general').trim().toLowerCase();
  const p = slugPart(purpose || f, 'general');

  if (f === 'profile' || f === 'profiles' || f === 'user') {
    const uid = ownerId ? String(ownerId).replace(/[^a-zA-Z0-9_-]/g, '') : 'shared';
    return `/Utsava/users/${uid}/profile`;
  }

  if (
    vendorId ||
    f === 'vendor' ||
    f === 'vendors' ||
    f === 'portfolio' ||
    f === 'services' ||
    f === 'venues' ||
    f === 'menus' ||
    VENDOR_PURPOSES.has(p)
  ) {
    const vid = vendorId ? String(vendorId).replace(/[^a-zA-Z0-9_-]/g, '') : 'general';
    const sub = VENDOR_PURPOSES.has(p) ? p : f === 'venues' ? 'venue' : f === 'menus' ? 'catering' : 'portfolio';
    return `/Utsava/vendors/${vid}/${sub}`;
  }

  if (eventId || f === 'event' || f === 'events') {
    const eid = eventId ? String(eventId).replace(/[^a-zA-Z0-9_-]/g, '') : 'general';
    const sub = p === 'cover' ? 'cover' : 'gallery';
    return `/Utsava/events/${eid}/${sub}`;
  }

  if (categoryId || f === 'category' || f === 'categories') {
    const cid = categoryId ? String(categoryId).replace(/[^a-zA-Z0-9_-]/g, '') : 'general';
    return `/Utsava/categories/${cid}`;
  }

  if (collectionId || f === 'collection' || f === 'collections') {
    const colId = collectionId ? String(collectionId).replace(/[^a-zA-Z0-9_-]/g, '') : 'general';
    return `/Utsava/collections/${colId}`;
  }

  if (f === 'banner' || f === 'banners') {
    return '/Utsava/banners';
  }

  if (f === 'admin' || f === 'gallery') {
    return '/Utsava/admin';
  }

  return `/Utsava/admin/${p}`;
}

export function sanitizeFileName(name = 'image.jpg') {
  const base = String(name || 'image.jpg')
    .trim()
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base.slice(0, 120) || `utsava-${Date.now()}.jpg`;
}

export function validateImageMetadata({ mimeType, sizeBytes, folder = 'general' }) {
  const normalizedMime = String(mimeType || '').toLowerCase().trim();
  if (!ALLOWED_IMAGE_MIME_TYPES.has(normalizedMime)) {
    throw new ApiError(
      400,
      'Unsupported image format. Allowed formats: JPEG, PNG, WebP, AVIF, and GIF.'
    );
  }
  const bytes = Number(sizeBytes);
  const maxAllowed =
    ['portfolio', 'gallery', 'events', 'vendors', 'venue', 'catering', 'decoration', 'banners'].includes(
      String(folder || '').toLowerCase()
    )
      ? MAX_PORTFOLIO_IMAGE_BYTES
      : MAX_IMAGE_BYTES;

  if (!Number.isFinite(bytes) || bytes <= 0) {
    throw new ApiError(400, 'Image file appears to be empty.');
  }
  if (bytes > maxAllowed) {
    throw new ApiError(
      400,
      `Image file exceeds the ${Math.round(maxAllowed / (1024 * 1024))}MB size limit.`
    );
  }
}

export function computeSha256(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

export function getClientUploadAuthParams() {
  const cfg = getImageKitConfig();
  const client = getImageKitClient();
  if (!cfg.configured || !client) {
    throw new ApiError(503, 'ImageKit media storage is not configured on the server.');
  }

  const expire = Math.floor(Date.now() / 1000) + 15 * 60;
  const token = crypto.randomUUID();
  const auth = client.helper.getAuthenticationParameters(token, expire);

  return {
    token: auth.token,
    expire: auth.expire,
    signature: auth.signature,
    publicKey: cfg.publicKey,
    urlEndpoint: cfg.urlEndpoint,
  };
}

export async function uploadBufferToImageKit({
  buffer,
  fileName,
  mimeType,
  folder = '/Utsava/admin',
  tags = [],
}) {
  const cfg = getImageKitConfig();
  const client = getImageKitClient();
  if (!cfg.configured || !client) {
    throw new ApiError(503, 'ImageKit media storage is not configured on the server.');
  }

  const resolvedFolder = folder.startsWith('/') ? folder : resolveImageKitFolder({ folder });
  validateImageMetadata({ mimeType, sizeBytes: buffer.length, folder });

  const safeName = sanitizeFileName(fileName);
  const uploadable = await toFile(buffer, safeName, { type: mimeType });

  try {
    const response = await client.files.upload({
      file: uploadable,
      fileName: safeName,
      folder: resolvedFolder,
      useUniqueFileName: false,
      tags: Array.isArray(tags) && tags.length ? tags.slice(0, 10) : ['utsava'],
    });

    return {
      fileId: response.fileId,
      url: response.url,
      filePath: response.filePath || '',
      name: response.name || safeName,
      thumbnailUrl: response.thumbnailUrl || response.url,
      size: response.size || buffer.length,
      width: response.width || null,
      height: response.height || null,
    };
  } catch (error) {
    logger.error('UPLOAD', 'ImageKit file upload failed', formatErrorDetails(error, { fileName: safeName, folder: resolvedFolder }));
    throw new ApiError(
      502,
      `Image upload failed: ${error?.message || 'Unable to reach ImageKit service.'}`
    );
  }
}

export async function deleteFileFromImageKit(fileId) {
  if (!fileId || typeof fileId !== 'string') return false;
  const client = getImageKitClient();
  if (!client) return false;

  try {
    await client.files.delete(fileId.trim());
    return true;
  } catch (error) {
    if (error?.status === 404 || error?.name === 'NotFoundError') {
      return false;
    }
    logger.error('UPLOAD', 'ImageKit failed to delete file', formatErrorDetails(error, { fileId }));
    return false;
  }
}

export function isValidImageKitAssetUrl(url) {
  if (!url || typeof url !== 'string') return false;
  const cfg = getImageKitConfig();
  const trimmed = url.trim();
  if (!cfg.urlEndpoint) return trimmed.startsWith('https://');
  return trimmed.startsWith(cfg.urlEndpoint);
}
