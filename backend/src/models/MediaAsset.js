import mongoose from 'mongoose';

export const MEDIA_OWNER_TYPES = ['User', 'Vendor', 'Event', 'Admin'];

const mediaAssetSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    ownerType: {
      type: String,
      enum: MEDIA_OWNER_TYPES,
      default: 'User',
      index: true,
    },
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
      default: null,
      index: true,
    },
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      default: null,
      index: true,
    },
    assetType: {
      type: String,
      enum: ['IMAGE', 'VIDEO', 'DOCUMENT'],
      default: 'IMAGE',
    },
    category: {
      type: String,
      default: 'General',
      trim: true,
      index: true,
    },
    title: {
      type: String,
      default: '',
      trim: true,
    },
    fileName: {
      type: String,
      default: '',
      trim: true,
    },
    originalName: {
      type: String,
      default: '',
      trim: true,
    },
    url: {
      type: String,
      required: true,
      trim: true,
    },
    imagekitFileId: {
      type: String,
      default: null,
      index: true,
    },
    imagekitFilePath: {
      type: String,
      default: '',
      trim: true,
    },
    folder: {
      type: String,
      default: '/Utsava/admin',
      trim: true,
    },
    purpose: {
      type: String,
      default: 'general',
      trim: true,
      index: true,
    },
    checksum: {
      type: String,
      default: null,
      index: true,
    },
    mimeType: {
      type: String,
      default: '',
      trim: true,
    },
    sizeBytes: {
      type: Number,
      default: 0,
    },
    width: {
      type: Number,
      default: null,
    },
    height: {
      type: Number,
      default: null,
    },
    thumbnailUrl: {
      type: String,
      default: '',
      trim: true,
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    uploaderName: {
      type: String,
      default: '',
      trim: true,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    isPublic: {
      type: Boolean,
      default: true,
      index: true,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    isDemo: {
      type: Boolean,
      default: false,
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

mediaAssetSchema.index({ ownerId: 1, purpose: 1, createdAt: -1 });
mediaAssetSchema.index({ vendorId: 1, purpose: 1, createdAt: -1 });

export const MediaAsset =
  mongoose.models.MediaAsset || mongoose.model('MediaAsset', mediaAssetSchema);
export default MediaAsset;
