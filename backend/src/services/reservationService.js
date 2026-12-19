import crypto from 'crypto';
import ResourceReservation from '../models/ResourceReservation.js';
import VendorAvailability from '../models/VendorAvailability.js';
import ApiError from '../utils/ApiError.js';
import { withOptionalTransaction } from '../config/db.js';
import logger, { formatErrorDetails } from '../utils/logger.js';

function expandSlots(slot = 'FULL_DAY') {
  if (slot === 'MORNING') return ['MORNING'];
  if (slot === 'EVENING') return ['EVENING'];
  return ['MORNING', 'EVENING'];
}

/**
 * Concurrency-safe reservation of a Venue or Vendor for a given date & slot.
 * Relies on MongoDB unique partial index on { resourceType, resourceId, date, slot }
 * for active ('HELD', 'CONFIRMED') reservations so concurrent requests cannot double-book.
 */
export async function reserveResourceAtomic({
  resourceType,
  resourceId,
  date,
  slot = 'FULL_DAY',
  eventId,
  eventFunctionId = null,
  createdBy = null,
  status = 'CONFIRMED',
}) {
  if (!resourceId || !date) return [];

  const slots = expandSlots(slot);

  if (resourceType === 'VENDOR') {
    const blocked = await VendorAvailability.findOne({
      vendorId: resourceId,
      date,
      status: 'BLOCKED',
      slot: { $in: ['FULL_DAY', ...slots] },
    });
    if (blocked) {
      throw new ApiError(
        409,
        `Vendor has marked ${date} as unavailable/blocked.`
      );
    }
  }

  // Check if already reserved by this exact eventFunction (idempotent re-confirm)
  const existingForSameEvent = await ResourceReservation.find({
    resourceType,
    resourceId,
    date,
    slot: { $in: slots },
    eventId,
    status: { $in: ['HELD', 'CONFIRMED'] },
  });
  if (existingForSameEvent.length === slots.length) {
    return existingForSameEvent;
  }

  const groupId = crypto.randomUUID();

  try {
    return await withOptionalTransaction(async (session) => {
      const created = [];
      for (const s of slots) {
        const alreadyHeldBySameEvent = existingForSameEvent.find((r) => r.slot === s);
        if (alreadyHeldBySameEvent) {
          created.push(alreadyHeldBySameEvent);
          continue;
        }
        const docs = await ResourceReservation.create(
          [
            {
              resourceType,
              resourceId,
              date,
              slot: s,
              reservationGroupId: groupId,
              eventId,
              eventFunctionId,
              status,
              createdBy,
            },
          ],
          session ? { session } : undefined
        );
        created.push(docs[0]);
      }
      return created;
    });
  } catch (error) {
    // Cleanup any partial slots if running on standalone MongoDB without replica set
    await ResourceReservation.deleteMany({ reservationGroupId: groupId }).catch((cleanupErr) => {
      logger.warn('BOOKING', 'Failed to clean up partial reservations', formatErrorDetails(cleanupErr, { groupId }));
    });

    if (error && error.code === 11000) {
      throw new ApiError(
        409,
        `${resourceType === 'VENUE' ? 'Venue' : 'Vendor'} is already reserved on ${date} (${slot}). Double booking is not permitted.`
      );
    }
    throw error;
  }
}

export async function releaseEventReservations(eventId) {
  return ResourceReservation.updateMany(
    { eventId, status: { $in: ['HELD', 'CONFIRMED'] } },
    { $set: { status: 'RELEASED' } }
  );
}
