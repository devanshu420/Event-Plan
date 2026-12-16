import { sanitizeMongoPayload } from '../utils/sanitize.js';

const ALLOWED_DOT_QUERY_KEYS = new Set([
  'hub.mode',
  'hub.verify_token',
  'hub.challenge',
]);

export function sanitizeRequest(req, _res, next) {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeMongoPayload(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    for (const key of Object.keys(req.query)) {
      if (ALLOWED_DOT_QUERY_KEYS.has(key)) continue;
      if (key.startsWith('$') || key.includes('.')) {
        delete req.query[key];
      }
    }
  }
  next();
}
