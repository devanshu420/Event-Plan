import mongoose from 'mongoose';

const vendorPackageSchema = new mongoose.Schema(
  {
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    listingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'VendorListing',
      default: null,
      index: true,
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'VendorCategory',
      default: null,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Package title is required'],
      trim: true,
      maxlength: 160,
    },
    description: {
      type: String,
      default: '',
      maxlength: 2500,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    pricingUnit: {
      type: String,
      default: 'per event',
      trim: true,
    },
    minGuests: { type: Number, default: null, min: 1 },
    maxGuests: { type: Number, default: null, min: 1 },
    inclusions: { type: [String], default: [] },
    exclusions: { type: [String], default: [] },
    menuItems: { type: [String], default: [] },
    liveCounters: { type: [String], default: [] },
    deliverables: { type: [String], default: [] },
    images: {
      type: [
        {
          url: { type: String, required: true, trim: true },
          fileId: { type: String, default: '', trim: true },
          title: { type: String, default: '', trim: true },
        },
      ],
      default: [],
    },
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

vendorPackageSchema.index({ vendorId: 1, isActive: 1 });

export const VendorPackage =
  mongoose.models.VendorPackage || mongoose.model('VendorPackage', vendorPackageSchema);
export default VendorPackage;
