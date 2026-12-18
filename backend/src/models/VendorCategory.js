import mongoose from 'mongoose';

export const DEFAULT_VENDOR_CATEGORIES = [
  { name: 'Waiter / Serving Staff', slug: 'waiter-serving-staff', group: 'Hospitality & Staffing' },
  { name: 'Catering / Food Provider', slug: 'catering-food-provider', group: 'Food & Hospitality' },
  { name: 'Decoration', slug: 'decoration', group: 'Decor & Styling' },
  { name: 'Tent Provider', slug: 'tent-provider', group: 'Infrastructure & Rentals' },
  { name: 'Stage and Mandap Decoration', slug: 'stage-mandap-decoration', group: 'Decor & Styling' },
  { name: 'Lighting and Sound', slug: 'lighting-and-sound', group: 'Production & AV' },
  { name: 'Venue / Banquet / Garden', slug: 'venue-banquet-garden', group: 'Venues' },
  { name: 'Photographer', slug: 'photographer', group: 'Media & Films' },
  { name: 'Videographer', slug: 'videographer', group: 'Media & Films' },
  { name: 'Makeup Artist', slug: 'makeup-artist', group: 'Beauty & Styling' },
  { name: 'DJ / Entertainment', slug: 'dj-entertainment', group: 'Entertainment' },
  { name: 'Transportation', slug: 'transportation', group: 'Logistics & Fleet' },
  { name: 'Furniture and Rental Equipment', slug: 'furniture-rental-equipment', group: 'Infrastructure & Rentals' },
  { name: 'Security Staff', slug: 'security-staff', group: 'Hospitality & Staffing' },
  { name: 'Housekeeping / Cleaning', slug: 'housekeeping-cleaning', group: 'Hospitality & Staffing' },
  { name: 'Event Support Staff', slug: 'event-support-staff', group: 'Hospitality & Staffing' },
  { name: 'Other Services', slug: 'other-services', group: 'Specialty' },
];

const vendorCategorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    group: { type: String, default: 'General', trim: true },
    description: { type: String, default: '', trim: true },
    image: { type: String, default: '', trim: true },
    imageFileId: { type: String, default: '', trim: true },
    isActive: { type: Boolean, default: true },
    displayOrder: { type: Number, default: 0 },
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

export const VendorCategory =
  mongoose.models.VendorCategory || mongoose.model('VendorCategory', vendorCategorySchema);
export default VendorCategory;
