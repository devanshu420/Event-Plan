import mongoose from 'mongoose';

const siteContentSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    heroHeadline: {
      type: String,
      default: 'Make Every Celebration Unforgettable.',
    },
    heroSubheading: {
      type: String,
      default:
        'Plan weddings, family celebrations, and special events with the right venues, vendors, services, and expert coordination — all in one place.',
    },
    featuredCities: {
      type: [String],
      default: ['Indore', 'Bhopal', 'Ujjain', 'Dewas'],
    },
    announcementBanner: {
      type: String,
      default: '',
    },
    testimonials: {
      type: [
        {
          authorName: { type: String, required: true, trim: true },
          eventType: { type: String, default: 'Wedding' },
          city: { type: String, default: 'Indore' },
          quote: { type: String, required: true, trim: true },
          isVerifiedCustomer: { type: Boolean, default: false },
          isDemo: { type: Boolean, default: true },
        },
      ],
      default: [],
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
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

export const SiteContent =
  mongoose.models.SiteContent || mongoose.model('SiteContent', siteContentSchema);
export default SiteContent;
