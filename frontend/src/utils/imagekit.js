import { mediaService } from '../services/mediaService';

const ALLOWED_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/gif',
]);

const MAX_DEFAULT_BYTES = 5 * 1024 * 1024;
const MAX_PORTFOLIO_BYTES = 10 * 1024 * 1024;

export function isImageKitUrl(url) {
  return typeof url === 'string' && url.includes('ik.imagekit.io/');
}

/**
 * Applies ImageKit URL transformation parameters (?tr=...) for responsive,
 * auto-formatted image delivery while leaving local or third-party URLs untouched.
 */
export function getOptimizedImageUrl(url, options = {}) {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!isImageKitUrl(trimmed)) return trimmed;

  const {
    width,
    height,
    quality = 80,
    format = 'auto',
    crop = 'maintain_ratio',
    focus,
  } = options;

  const transforms = [];
  if (width) transforms.push(`w-${Math.round(width)}`);
  if (height) transforms.push(`h-${Math.round(height)}`);
  if (crop && (width || height)) transforms.push(`c-${crop}`);
  if (focus) transforms.push(`fo-${focus}`);
  if (quality) transforms.push(`q-${quality}`);
  if (format) transforms.push(`f-${format}`);

  if (transforms.length === 0) return trimmed;

  const sep = trimmed.includes('?') ? '&' : '?';
  if (trimmed.includes('tr=')) {
    return trimmed;
  }
  return `${trimmed}${sep}tr=${transforms.join(',')}`;
}

export function validateClientImageFile(file, folder = 'general') {
  if (!file) {
    throw new Error('Please choose an image file.');
  }
  const type = String(file.type || '').toLowerCase();
  if (!ALLOWED_TYPES.has(type)) {
    throw new Error('Unsupported file type. Please select a JPG, PNG, WebP, AVIF, or GIF image.');
  }
  const maxBytes =
    folder === 'portfolio' || folder === 'gallery' || folder === 'events'
      ? MAX_PORTFOLIO_BYTES
      : MAX_DEFAULT_BYTES;
  if (file.size <= 0) {
    throw new Error('Selected file is empty.');
  }
  if (file.size > maxBytes) {
    throw new Error(`Image size must be under ${Math.round(maxBytes / (1024 * 1024))}MB.`);
  }
}

async function computeFileSha256(file) {
  if (!window.crypto?.subtle) return '';
  const buffer = await file.arrayBuffer();
  const hashBuffer = await window.crypto.subtle.digest('SHA-256', buffer);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Could not read selected file.'));
    reader.readAsDataURL(file);
  });
}

function uploadViaXhrToImageKit({ file, fileName, folder, auth, onProgress }) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', 'https://upload.imagekit.io/api/v1/files/upload');

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && typeof onProgress === 'function') {
        const pct = Math.min(95, Math.round((event.loaded / event.total) * 90));
        onProgress(pct);
      }
    };

    xhr.onload = () => {
      try {
        const parsed = JSON.parse(xhr.responseText || '{}');
        if (xhr.status >= 200 && xhr.status < 300 && parsed.url) {
          resolve(parsed);
        } else {
          reject(new Error(parsed.message || `Upload failed (${xhr.status})`));
        }
      } catch {
        reject(new Error('Invalid response from ImageKit upload server.'));
      }
    };

    xhr.onerror = () => reject(new Error('Network error during ImageKit upload.'));
    xhr.ontimeout = () => reject(new Error('Image upload timed out.'));

    const formData = new FormData();
    formData.append('file', file);
    formData.append('fileName', fileName);
    formData.append('publicKey', auth.publicKey);
    formData.append('signature', auth.signature);
    formData.append('expire', String(auth.expire));
    formData.append('token', auth.token);
    formData.append('folder', folder);
    formData.append('useUniqueFileName', 'true');

    xhr.send(formData);
  });
}

export async function uploadImageToImageKit(
  file,
  {
    folder = 'general',
    category = 'General',
    title = '',
    vendorId = null,
    eventId = null,
    replaceFileId = null,
    isPublic = false,
    onProgress,
  } = {}
) {
  validateClientImageFile(file, folder);
  if (typeof onProgress === 'function') onProgress(5);

  const checksum = await computeFileSha256(file);
  if (typeof onProgress === 'function') onProgress(12);

  const prep = await mediaService.prepareUpload({
    fileName: file.name,
    mimeType: file.type,
    sizeBytes: file.size,
    folder,
    checksum,
  });

  if (prep.duplicate && prep.url) {
    if (typeof onProgress === 'function') onProgress(100);
    return {
      url: prep.url,
      fileId: prep.fileId || prep.asset?.imagekitFileId || '',
      asset: prep.asset,
      duplicate: true,
    };
  }

  try {
    const ikRes = await uploadViaXhrToImageKit({
      file,
      fileName: prep.fileName || file.name,
      folder: prep.folder || `/utsava/${folder}`,
      auth: prep.auth,
      onProgress,
    });

    if (typeof onProgress === 'function') onProgress(96);

    const registered = await mediaService.registerUpload({
      url: ikRes.url,
      fileId: ikRes.fileId,
      filePath: ikRes.filePath || '',
      name: ikRes.name || file.name,
      mimeType: file.type,
      sizeBytes: file.size,
      checksum,
      folder,
      category,
      title: title || file.name,
      vendorId,
      eventId,
      replaceFileId,
      isPublic,
    });

    if (typeof onProgress === 'function') onProgress(100);
    return {
      url: registered.url,
      fileId: registered.fileId,
      asset: registered.asset,
      duplicate: false,
    };
  } catch {
    // Fallback to backend-proxied ImageKit upload if direct browser upload is blocked
    if (typeof onProgress === 'function') onProgress(35);
    const dataUrl = await readFileAsDataUrl(file);
    if (typeof onProgress === 'function') onProgress(65);
    const res = await mediaService.uploadDirect({
      fileBase64: dataUrl,
      fileName: file.name,
      mimeType: file.type,
      folder,
      category,
      title: title || file.name,
      checksum,
      vendorId,
      eventId,
      replaceFileId,
      isPublic,
    });
    if (typeof onProgress === 'function') onProgress(100);
    return {
      url: res.url,
      fileId: res.fileId,
      asset: res.asset,
      duplicate: Boolean(res.duplicate),
    };
  }
}
