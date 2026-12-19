import mongoose from 'mongoose';

export const LISTING_TYPES = [
  'VENUE',
  'CATERING',
  'DECORATION',
  'LIGHTING',
  'PHOTOGRAPHY',
  'ENTERTAINMENT',
  'PLANNING',
  'STAFFING',
  'RENTALS',
  'MAKEUP',
  'MEHENDI',
  'TRANSPORT',
  'INVITATIONS',
  'RITUALS',
  'GENERAL',
];

export const LISTING_APPROVAL_STATUSES = ['draft', 'pending', 'approved', 'rejected', 'suspended'];

const vendorListingSchema = new mongoose.Schema(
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
      required: [true, 'Listing title is required'],
      trim: true,
      maxlength: 160,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    listingType: {
      type: String,
      enum: LISTING_TYPES,
      default: 'GENERAL',
      index: true,
    },
    venueSubType: {
      type: String,
      default: '',
      trim: true,
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'VendorCategory',
      default: null,
      index: true,
    },
    subcategoryIds: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'VendorCategory' }],
      default: [],
      index: true,
    },
    description: {
      type: String,
      default: '',
      maxlength: 3000,
    },
    address: { type: String, default: '', trim: true, maxlength: 400 },
    city: { type: String, required: true, default: 'Orai', trim: true, index: true },
    district: { type: String, default: 'Jalaun', trim: true, index: true },
    state: { type: String, default: 'Uttar Pradesh', trim: true },
    pincode: { type: String, default: '', trim: true },
    serviceCities: { type: [String], default: ['Orai'], index: true },
    contactPhone: { type: String, default: '', trim: true },
    contactEmail: { type: String, default: '', trim: true },
    mapLocation: {
      googleMapsUrl: { type: String, default: '', trim: true },
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
    },
    specifications: {
      areaSqFt: { type: Number, default: null },
      indoorAreaSqFt: { type: Number, default: null },
      outdoorAreaSqFt: { type: Number, default: null },
      capacityMin: { type: Number, default: null },
      capacityMax: { type: Number, default: null, index: true },
      seatingCapacity: { type: Number, default: null },
      floatingCapacity: { type: Number, default: null },
      roomsCount: { type: Number, default: 0 },
      parkingSpaces: { type: Number, default: 0 },
      acAvailable: { type: Boolean, default: false },
      powerBackup: { type: Boolean, default: true },
      cateringAvailable: { type: Boolean, default: false },
      decorationAvailable: { type: Boolean, default: false },
      accommodationAvailable: { type: Boolean, default: false },
      teamSize: { type: Number, default: 1 },
      extraDetails: { type: mongoose.Schema.Types.Mixed, default: {} },
    },
    pricing: {
      startingPrice: { type: Number, default: 0, min: 0, index: true },
      perPlatePrice: { type: Number, default: null, min: 0 },
      rentalPrice: { type: Number, default: null, min: 0 },
      additionalCharges: { type: String, default: '', trim: true },
      advanceRequired: { type: String, default: '', trim: true },
      unit: { type: String, default: 'per event', trim: true },
      displayLabel: { type: String, default: 'Custom Quote', trim: true },
    },
    coverImage: { type: String, default: '', trim: true },
    coverImageFileId: { type: String, default: '', trim: true },
    images: {
      type: [
        {
          url: { type: String, required: true, trim: true },
          fileId: { type: String, default: '', trim: true },
          mediaAssetId: { type: mongoose.Schema.Types.ObjectId, ref: 'MediaAsset', default: null },
          section: { type: String, default: 'gallery', trim: true },
          title: { type: String, default: '', trim: true },
          isPrimary: { type: Boolean, default: false },
        },
      ],
      default: [],
    },
    approvalStatus: {
      type: String,
      enum: LISTING_APPROVAL_STATUSES,
      default: 'pending',
      index: true,
    },
    rejectionReason: { type: String, default: '', maxlength: 1000 },
    isActive: { type: Boolean, default: true, index: true },
    isFeatured: { type: Boolean, default: false, index: true },
    rating: {
      average: { type: Number, default: 0, min: 0, max: 5, index: true },
      totalReviews: { type: Number, default: 0, min: 0 },
      distribution: {
        1: { type: Number, default: 0 },
        2: { type: Number, default: 0 },
        3: { type: Number, default: 0 },
        4: { type: Number, default: 0 },
        5: { type: Number, default: 0 },
      },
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

vendorListingSchema.index({ approvalStatus: 1, isActive: 1, categoryId: 1, city: 1 });
vendorListingSchema.index({ vendorId: 1, approvalStatus: 1, isActive: 1 });
vendorListingSchema.index({ title: 'text', description: 'text', city: 'text', district: 'text' });

export const VendorListing =
  mongoose.models.VendorListing || mongoose.model('VendorListing', vendorListingSchema);
export default VendorListing;
