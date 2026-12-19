import mongoose from 'mongoose';

const eventCollectionSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    kind: {
      type: String,
      enum: ['STORY', 'COLLECTION', 'TRENDING_EVENT', 'SERVICE_HIGHLIGHT'],
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    subtitle: { type: String, default: '', trim: true, maxlength: 400 },
    category: { type: String, default: '', trim: true, index: true },
    categorySlug: { type: String, default: 'weddings', trim: true },
    path: { type: String, default: '', trim: true },
    location: { type: String, default: 'Orai, Jalaun, Uttar Pradesh', trim: true },
    guestRange: { type: String, default: '', trim: true },
    itemCountLabel: { type: String, default: '', trim: true },
    imageUrl: { type: String, required: true, trim: true },
    imageFileId: { type: String, default: '', trim: true },
    displayOrder: { type: Number, default: 1 },
    isFeatured: { type: Boolean, default: false, index: true },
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

eventCollectionSchema.index({ kind: 1, isActive: 1, displayOrder: 1 });

export const EventCollection =
  mongoose.models.EventCollection || mongoose.model('EventCollection', eventCollectionSchema);
export default EventCollection;
