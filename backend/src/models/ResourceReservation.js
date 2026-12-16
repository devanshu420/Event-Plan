import mongoose from 'mongoose';

const resourceReservationSchema = new mongoose.Schema(
  {
    resourceType: {
      type: String,
      enum: ['VENUE', 'VENDOR'],
      required: true,
      index: true,
    },
    resourceId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    date: {
      type: String, // YYYY-MM-DD
      required: true,
      trim: true,
    },
    slot: {
      type: String,
      enum: ['MORNING', 'EVENING'],
      required: true,
    },
    reservationGroupId: {
      type: String,
      required: true,
      index: true,
    },
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
      index: true,
    },
    eventFunctionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'EventFunction',
      default: null,
    },
    status: {
      type: String,
      enum: ['HELD', 'CONFIRMED', 'RELEASED'],
      default: 'CONFIRMED',
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = String(ret._id);
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Guarantees no concurrent double-booking for the same venue/vendor on the same date & slot
resourceReservationSchema.index(
  { resourceType: 1, resourceId: 1, date: 1, slot: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $in: ['HELD', 'CONFIRMED'] } },
  }
);

export const ResourceReservation =
  mongoose.models.ResourceReservation ||
  mongoose.model('ResourceReservation', resourceReservationSchema);
export default ResourceReservation;
