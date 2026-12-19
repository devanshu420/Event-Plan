import mongoose from 'mongoose';
import ApiError from './ApiError.js';

export function isValidObjectId(value) {
  return Boolean(value && mongoose.Types.ObjectId.isValid(String(value)));
}

export function assertValidObjectId(value, label = 'identifier') {
  if (!isValidObjectId(value)) {
    throw new ApiError(400, `Invalid ${label} provided.`, [], 'INVALID_OBJECT_ID');
  }
  return String(value);
}

export function parseFiniteNumber(value, label = 'value', { min = -Infinity, max = Infinity } = {}) {
  const num = Number(value);
  if (!Number.isFinite(num)) {
    throw new ApiError(400, `Invalid numeric ${label} provided.`, [], 'VALIDATION_ERROR');
  }
  if (num < min || num > max) {
    throw new ApiError(400, `${label} must be between ${min} and ${max}.`, [], 'VALIDATION_ERROR');
  }
  return num;
}

export function parseValidDate(value, label = 'date') {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new ApiError(400, `Invalid ${label} provided.`, [], 'VALIDATION_ERROR');
  }
  return parsed;
}
