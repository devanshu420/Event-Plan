import mongoose from 'mongoose';

export const PRICING_MODELS = [
  'FIXED',
  'PER_PERSON',
  'PER_HOUR',
  'PER_DAY',
  'PER_UNIT',
  'PER_KM',
  'CUSTOM',
];

const vendorServiceSchema = new mongoose.Schema(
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
    title: {
      type: String,
      required: [true, 'Service title is required'],
      trim: true,
      maxlength: 140,
    },
    category: {
      type: String,
      required: [true, 'Service category is required'],
      trim: true,
      index: true,
    },
    description: {
      type: String,
      default: '',
      maxlength: 2000,
    },
    pricingModel: {
      type: String,
      enum: PRICING_MODELS,
      default: 'FIXED',
    },
    unitPrice: {
      type: Number,
      default: 0,
      min: 0,
    },
    unitLabel: {
      type: String,
      default: 'event',
      trim: true,
    },
    minQuantity: {
      type: Number,
      default: 1,
      min: 1,
    },
    maxQuantity: {
      type: Number,
      default: null,
    },
    inclusions: {
      type: [String],
      default: [],
    },
    exclusions: {
      type: [String],
      default: [],
    },
    images: {
      type: [String],
      default: [],
    },
    imageFileIds: {
      type: [String],
      default: [],
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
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

vendorServiceSchema.index({ vendorId: 1, isActive: 1 });

export const VendorService =
  mongoose.models.VendorService || mongoose.model('VendorService', vendorServiceSchema);
export default VendorService;
