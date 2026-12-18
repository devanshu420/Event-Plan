import mongoose from 'mongoose';

export const VENDOR_APPROVAL_STATUSES = [
  'PENDING_APPROVAL',
  'UNDER_REVIEW',
  'APPROVED',
  'REJECTED',
];

export const VENDOR_OPERATIONAL_STATUSES = ['ACTIVE', 'SUSPENDED'];

const vendorSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    ownerName: {
      type: String,
      required: [true, 'Owner or contact person name is required'],
      trim: true,
      maxlength: 120,
    },
    businessName: {
      type: String,
      required: [true, 'Business name is required'],
      trim: true,
      maxlength: 140,
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
      trim: true,
    },
    vendorType: {
      type: String,
      required: [true, 'Vendor category is required'],
      trim: true,
      index: true,
    },
    additionalCategories: {
      type: [String],
      default: [],
    },
    description: {
      type: String,
      required: [true, 'Business description is required'],
      maxlength: 3000,
    },
    businessAddress: {
      type: String,
      default: '',
      trim: true,
      maxlength: 400,
    },
    city: {
      type: String,
      required: true,
      default: 'Indore',
      trim: true,
      index: true,
    },
    serviceAreas: {
      type: [String],
      default: ['Indore'],
      index: true,
    },
    travelRadiusKm: {
      type: Number,
      default: 50,
      min: 0,
      max: 2000,
    },
    experienceYears: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    teamSize: {
      type: Number,
      default: 1,
      min: 1,
      max: 5000,
    },
    facilities: {
      type: [String],
      default: [],
    },
    categorySpecificDetails: {
      waiterCount: { type: Number, default: null },
      cuisines: { type: [String], default: [] },
      servingCapacity: { type: Number, default: null },
      tentTypes: { type: [String], default: [] },
      tentDimensions: { type: String, default: '' },
      decorationThemes: { type: [String], default: [] },
      stageSizes: { type: [String], default: [] },
      vehiclesAvailable: { type: [String], default: [] },
      notes: { type: String, default: '' },
    },
    servicesSummary: {
      type: [String],
      default: [],
    },
    pricing: {
      startingPrice: { type: Number, default: null, min: 0 },
      maxPrice: { type: Number, default: null, min: 0 },
      pricingModel: {
        type: String,
        enum: ['FIXED', 'PER_PERSON', 'PER_HOUR', 'PER_DAY', 'PER_UNIT', 'PER_KM', 'CUSTOM'],
        default: 'CUSTOM',
      },
      unit: { type: String, default: '' },
      displayLabel: { type: String, default: '' },
      isPriceVerified: { type: Boolean, default: false },
    },
    portfolio: {
      type: [
        {
          type: { type: String, enum: ['IMAGE', 'VIDEO'], default: 'IMAGE' },
          url: { type: String, required: true, trim: true },
          fileId: { type: String, default: '', trim: true },
          title: { type: String, default: '', trim: true },
        },
      ],
      default: [],
    },
    profileImage: {
      type: String,
      default: '',
      trim: true,
    },
    profileImageFileId: {
      type: String,
      default: '',
      trim: true,
    },
    documents: {
      type: [
        {
          label: { type: String, trim: true },
          url: { type: String, trim: true },
          verified: { type: Boolean, default: false },
        },
      ],
      default: [],
    },
    approvalStatus: {
      type: String,
      enum: VENDOR_APPROVAL_STATUSES,
      default: 'PENDING_APPROVAL',
      index: true,
    },
    operationalStatus: {
      type: String,
      enum: VENDOR_OPERATIONAL_STATUSES,
      default: 'ACTIVE',
      index: true,
    },
    isVerified: {
      type: Boolean,
      default: false,
      index: true,
    },
    isDemo: {
      type: Boolean,
      default: false,
    },
    rejectionReason: {
      type: String,
      default: '',
      maxlength: 1000,
    },
    adminNotes: {
      type: String,
      default: '',
      maxlength: 2000,
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    approvedAt: {
      type: Date,
      default: null,
    },
    suspendedAt: {
      type: Date,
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

vendorSchema.index({ approvalStatus: 1, operationalStatus: 1, vendorType: 1, city: 1 });
vendorSchema.index({ businessName: 'text', description: 'text', vendorType: 'text', city: 'text' });

export const Vendor = mongoose.models.Vendor || mongoose.model('Vendor', vendorSchema);
export default Vendor;
