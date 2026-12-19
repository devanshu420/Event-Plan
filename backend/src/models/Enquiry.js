import mongoose from 'mongoose';

export const ENQUIRY_STATUSES = [
  'NEW',
  'CONTACTED',
  'REQUIREMENTS_COLLECTED',
  'VENDOR_COORDINATION',
  'QUOTATION_IN_PROGRESS',
  'QUOTED',
  'APPROVED',
  'REJECTED',
  'CONVERTED',
  'CANCELLED',
];

const enquirySchema = new mongoose.Schema(
  {
    referenceNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      default: null,
      index: true,
    },
    contactInfo: {
      fullName: { type: String, required: true, trim: true },
      phone: { type: String, required: true, trim: true },
      email: { type: String, required: true, lowercase: true, trim: true },
      preferredCallbackTime: { type: String, default: 'Anytime (10 AM – 7 PM)', trim: true },
    },
    city: { type: String, required: true, default: 'Indore', trim: true, index: true },
    location: { type: String, default: '', trim: true },
    eventType: { type: String, required: true, trim: true, index: true },
    title: { type: String, required: true, trim: true },
    preferredDates: {
      preferredDate: { type: String, required: true, trim: true },
      alternativeDate: { type: String, default: '', trim: true },
      flexibleRange: { type: String, default: '', trim: true },
      numberOfFunctions: { type: Number, default: 1, min: 1, max: 20 },
      approximateTimings: { type: String, default: 'Evening', trim: true },
    },
    guestBreakdown: {
      total: { type: Number, required: true, min: 1, max: 50000 },
      adults: { type: Number, default: 0, min: 0 },
      children: { type: Number, default: 0, min: 0 },
      mealPreferences: { type: [String], default: ['Vegetarian'] },
      accommodationNeeds: { type: Boolean, default: false },
      accommodationRooms: { type: Number, default: 0, min: 0 },
      transportRequirements: { type: Boolean, default: false },
    },
    selectedPackageId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Package',
      default: null,
    },
    selectedServices: { type: [String], default: [] },
    referenceVendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
      default: null,
      index: true,
    },
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
      default: null,
      index: true,
    },
    listingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'VendorListing',
      default: null,
      index: true,
    },
    serviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'VendorService',
      default: null,
    },
    weddingFunctionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'WeddingFunction',
      default: null,
    },
    vendorResponse: {
      message: { type: String, default: '', trim: true },
      quotationAmount: { type: Number, default: null, min: 0 },
      respondedAt: { type: Date, default: null },
      respondedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    },
    customBuilderConfig: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    estimatedBudgetRange: { type: String, default: '', trim: true },
    backendEstimatedTotal: { type: Number, default: 0, min: 0 },
    missingEssentialsWarnings: { type: [String], default: [] },
    additionalNotes: { type: String, default: '', maxlength: 3000 },
    status: {
      type: String,
      enum: ENQUIRY_STATUSES,
      default: 'NEW',
      index: true,
    },
    assignedVendorIds: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Vendor' }],
      default: [],
    },
    followUps: {
      type: [
        {
          note: { type: String, required: true, trim: true },
          byUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
          nextFollowUpAt: { type: Date, default: null },
          createdAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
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

enquirySchema.index({ status: 1, createdAt: -1 });
enquirySchema.index({ customerId: 1, createdAt: -1 });

export const Enquiry = mongoose.models.Enquiry || mongoose.model('Enquiry', enquirySchema);
export default Enquiry;
