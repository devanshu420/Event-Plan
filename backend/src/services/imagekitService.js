import crypto from 'crypto';
import { toFile } from '@imagekit/nodejs';
import ApiError from '../utils/ApiError.js';
import { getImageKitClient, getImageKitConfig } from '../config/imagekit.js';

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

const FOLDER_MAP = {
  profile: '/utsava/profiles',
  profiles: '/utsava/profiles',
  events: '/utsava/events',
  event: '/utsava/events',
  vendors: '/utsava/vendors',
  vendor: '/utsava/vendors',
  portfolio: '/utsava/vendors/portfolio',
  services: '/utsava/services',
  service: '/utsava/services',
  categories: '/utsava/categories',
  category: '/utsava/categories',
  collections: '/utsava/collections',
  collection: '/utsava/collections',
  gallery: '/utsava/gallery',
  venues: '/utsava/venues',
  menus: '/utsava/menus',
  general: '/utsava/general',
};

export function resolveImageKitFolder(folder = 'general') {
  const key = String(folder || 'general').trim().toLowerCase();
  return FOLDER_MAP[key] || FOLDER_MAP.general;
}

export function sanitizeFileName(name = 'image.jpg') {
  const base = String(name || 'image.jpg')
    .trim()
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base.slice(0, 100) || `utsava-${Date.now()}.jpg`;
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
    folder === 'portfolio' || folder === 'gallery' || folder === 'events'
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

  const expire = Math.floor(Date.now() / 1000) + 15 * 60; // 15 min window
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
  folder = 'general',
  tags = [],
}) {
  const cfg = getImageKitConfig();
  const client = getImageKitClient();
  if (!cfg.configured || !client) {
    throw new ApiError(503, 'ImageKit media storage is not configured on the server.');
  }

  validateImageMetadata({ mimeType, sizeBytes: buffer.length, folder });

  const resolvedFolder = resolveImageKitFolder(folder);
  const safeName = sanitizeFileName(fileName);
  const uploadable = await toFile(buffer, safeName, { type: mimeType });

  try {
    const response = await client.files.upload({
      file: uploadable,
      fileName: safeName,
      folder: resolvedFolder,
      useUniqueFileName: true,
      tags: Array.isArray(tags) && tags.length ? tags.slice(0, 10) : ['utsava', folder],
    });

    return {
      fileId: response.fileId,
      url: response.url,
      filePath: response.filePath || '',
      name: response.name || safeName,
      thumbnailUrl: response.thumbnailUrl || response.url,
      size: response.size || buffer.length,
    };
  } catch (error) {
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
    // Ignore 404 NotFoundError if file was already removed in ImageKit
    if (error?.status === 404 || error?.name === 'NotFoundError') {
      return false;
    }
    console.error('[ImageKit] Failed to delete file:', fileId, error?.message || error);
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
