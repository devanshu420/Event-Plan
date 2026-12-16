import mongoose from 'mongoose';

const savedItemSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    itemType: {
      type: String,
      enum: ['EVENT', 'SERVICE', 'VENDOR', 'VENUE', 'PACKAGE', 'INSPIRATION', 'event', 'service', 'vendor'],
      required: true,
    },
    itemId: {
      type: String,
      required: true,
      trim: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    subtitle: {
      type: String,
      default: '',
      trim: true,
    },
    image: {
      type: String,
      default: '',
      trim: true,
    },
    path: {
      type: String,
      required: true,
      trim: true,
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

savedItemSchema.index({ userId: 1, itemType: 1, itemId: 1 }, { unique: true });

export const SavedItem =
  mongoose.models.SavedItem || mongoose.model('SavedItem', savedItemSchema);
export default SavedItem;
