import mongoose from 'mongoose';

const vendorFunctionMappingSchema = new mongoose.Schema(
  {
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
      required: true,
      index: true,
    },
    listingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'VendorListing',
      default: null,
      index: true,
    },
    functionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'WeddingFunction',
      required: true,
      index: true,
    },
    serviceIds: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'VendorService' }],
      default: [],
    },
    notes: { type: String, default: '', trim: true },
    isActive: { type: Boolean, default: true, index: true },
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

vendorFunctionMappingSchema.index(
  { vendorId: 1, listingId: 1, functionId: 1 },
  { unique: true }
);
vendorFunctionMappingSchema.index({ functionId: 1, isActive: 1 });

export const VendorFunctionMapping =
  mongoose.models.VendorFunctionMapping ||
  mongoose.model('VendorFunctionMapping', vendorFunctionMappingSchema);
export default VendorFunctionMapping;
