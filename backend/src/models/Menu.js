import mongoose from 'mongoose';

const menuSchema = new mongoose.Schema(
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
    cuisineType: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    dietaryTags: {
      type: [String],
      enum: ['VEGETARIAN', 'JAIN', 'VEGAN', 'NON_VEGETARIAN'],
      default: ['VEGETARIAN'],
      index: true,
    },
    allergyHandling: {
      type: Boolean,
      default: false,
      index: true,
    },
    dishCount: {
      type: Number,
      default: 12,
      min: 1,
    },
    liveCounters: {
      type: [String],
      default: [],
    },
    servingFormat: {
      type: String,
      default: 'Buffet with plated VIP tables',
      trim: true,
    },
    indicativePerPlatePrice: {
      type: Number,
      default: 0,
      min: 0,
    },
    dishes: {
      starters: { type: [String], default: [] },
      mains: { type: [String], default: [] },
      breadsAndRice: { type: [String], default: [] },
      desserts: { type: [String], default: [] },
      beverages: { type: [String], default: [] },
    },
    description: {
      type: String,
      default: '',
      maxlength: 1500,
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

export const Menu = mongoose.models.Menu || mongoose.model('Menu', menuSchema);
export default Menu;
