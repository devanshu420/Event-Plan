import mongoose from 'mongoose';

export const VENUE_TYPES = [
  'Garden',
  'Banquet',
  'Community Hall',
  'Resort',
  'Farmhouse',
  'Guest House',
];

const venueSchema = new mongoose.Schema(
  {
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
      default: null,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    venueType: {
      type: String,
      enum: VENUE_TYPES,
      required: true,
      index: true,
    },
    city: {
      type: String,
      required: true,
      default: 'Indore',
      trim: true,
      index: true,
    },
    location: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    address: {
      type: String,
      default: '',
      trim: true,
    },
    capacityMin: {
      type: Number,
      default: 50,
      min: 1,
    },
    capacityMax: {
      type: Number,
      required: true,
      min: 1,
      index: true,
    },
    indoorOutdoor: {
      type: String,
      enum: ['INDOOR', 'OUTDOOR', 'BOTH'],
      default: 'BOTH',
      index: true,
    },
    parkingCapacity: {
      type: Number,
      default: 0,
      min: 0,
    },
    roomsCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    hasPowerBackup: {
      type: Boolean,
      default: true,
      index: true,
    },
    isAccessible: {
      type: Boolean,
      default: true,
      index: true,
    },
    facilities: {
      type: [String],
      default: [],
    },
    indicativePrice: {
      type: Number,
      default: 0,
      min: 0,
    },
    pricingLabel: {
      type: String,
      default: 'Indicative Price · Subject to date & vendor confirmation',
    },
    description: {
      type: String,
      default: '',
      maxlength: 2500,
    },
    images: {
      type: [String],
      default: [],
    },
    imageFileIds: {
      type: [String],
      default: [],
    },
    isDemo: {
      type: Boolean,
      default: false,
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

venueSchema.index({ city: 1, venueType: 1, capacityMax: 1, isActive: 1 });

export const Venue = mongoose.models.Venue || mongoose.model('Venue', venueSchema);
export default Venue;
