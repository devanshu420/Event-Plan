import mongoose from 'mongoose';

const vendorAvailabilitySchema = new mongoose.Schema(
  {
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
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
      enum: ['FULL_DAY', 'MORNING', 'EVENING'],
      default: 'FULL_DAY',
    },
    status: {
      type: String,
      enum: ['AVAILABLE', 'BLOCKED', 'RESERVED'],
      default: 'BLOCKED',
    },
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      default: null,
    },
    notes: {
      type: String,
      default: '',
      maxlength: 300,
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

vendorAvailabilitySchema.index({ vendorId: 1, date: 1, slot: 1 }, { unique: true });

export const VendorAvailability =
  mongoose.models.VendorAvailability ||
  mongoose.model('VendorAvailability', vendorAvailabilitySchema);
export default VendorAvailability;
