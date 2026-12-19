import mongoose from 'mongoose';

const homepageBannerSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 180 },
    subtitle: { type: String, default: '', trim: true, maxlength: 500 },
    kicker: { type: String, default: '', trim: true, maxlength: 140 },
    ctaLabel: { type: String, default: 'Get a Quote / Start Planning', trim: true },
    ctaLink: { type: String, default: '/plan', trim: true },
    secondaryCtaLabel: { type: String, default: 'Packages', trim: true },
    secondaryCtaLink: { type: String, default: '/packages', trim: true },
    placement: {
      type: String,
      enum: ['HERO', 'PROMO', 'CATEGORY'],
      default: 'HERO',
      index: true,
    },
    imageUrl: { type: String, required: true, trim: true },
    imageFileId: { type: String, default: '', trim: true },
    displayOrder: { type: Number, default: 1 },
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

homepageBannerSchema.index({ placement: 1, isActive: 1, displayOrder: 1 });

export const HomepageBanner =
  mongoose.models.HomepageBanner || mongoose.model('HomepageBanner', homepageBannerSchema);
export default HomepageBanner;
