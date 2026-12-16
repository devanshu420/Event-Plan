/**
 * Strips MongoDB operator injection keys ($-prefixed or containing dots)
 * and trims strings cleanly.
 */
export function sanitizeMongoPayload(value) {
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeMongoPayload(item));
  }
  if (value && typeof value === 'object') {
    const clean = {};
    for (const [key, val] of Object.entries(value)) {
      if (key.startsWith('$') || key.includes('.')) {
        continue;
      }
      clean[key] = sanitizeMongoPayload(val);
    }
    return clean;
  }
  if (typeof value === 'string') {
    return value.trim();
  }
  return value;
}

export function isValidEmail(email) {
  if (typeof email !== 'string') return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim().toLowerCase());
}

/**
 * Normalizes phone numbers into E.164 international format (e.g., +919876543210).
 * Accepts 10-digit Indian numbers, 91-prefixed 12-digit numbers, or +<country><number>.
 */
export function normalizePhone(phone) {
  if (typeof phone !== 'string') return '';
  const trimmed = phone.trim();
  if (!trimmed) return '';

  const hasPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/\D/g, '');
  if (!digits) return '';

  if (hasPlus) {
    return `+${digits}`;
  }
  if (digits.length === 10 && /^[6-9]\d{9}$/.test(digits)) {
    return `+91${digits}`;
  }
  if (digits.length === 11 && digits.startsWith('0') && /^0[6-9]\d{9}$/.test(digits)) {
    return `+91${digits.slice(1)}`;
  }
  if (digits.length === 12 && digits.startsWith('91')) {
    return `+${digits}`;
  }
  return `+${digits}`;
}

export function isValidPhone(phone) {
  const normalized = normalizePhone(phone);
  return /^\+[1-9]\d{7,14}$/.test(normalized);
}

export function toWhatsAppRecipient(phone) {
  return normalizePhone(phone).replace(/^\+/, '');
}

export function validatePasswordStrength(password) {
  if (typeof password !== 'string') {
    return 'Password is required.';
  }
  if (password.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  if (!/[A-Z]/.test(password)) {
    return 'Password must include at least one uppercase letter.';
  }
  if (!/[a-z]/.test(password)) {
    return 'Password must include at least one lowercase letter.';
  }
  if (!/\d/.test(password)) {
    return 'Password must include at least one number.';
  }
  return null;
}

export function isSafeMediaUrl(url) {
  if (!url) return true;
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}
