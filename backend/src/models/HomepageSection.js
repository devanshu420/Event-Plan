import mongoose from 'mongoose';

const homepageSectionSchema = new mongoose.Schema(
  {
    sectionKey: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    kicker: { type: String, default: '', trim: true },
    title: { type: String, required: true, trim: true },
    subtitle: { type: String, default: '', trim: true },
    actionLabel: { type: String, default: 'View All', trim: true },
    actionTo: { type: String, default: '/explore', trim: true },
    maxMobileItems: { type: Number, default: 4, min: 1, max: 12 },
    maxDesktopItems: { type: Number, default: 8, min: 1, max: 24 },
    displayOrder: { type: Number, default: 1 },
    isVisible: { type: Boolean, default: true, index: true },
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

homepageSectionSchema.index({ isVisible: 1, displayOrder: 1 });

export const HomepageSection =
  mongoose.models.HomepageSection || mongoose.model('HomepageSection', homepageSectionSchema);
export default HomepageSection;
