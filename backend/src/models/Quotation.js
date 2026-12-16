import mongoose from 'mongoose';

export const QUOTATION_STATUSES = [
  'DRAFT',
  'SENT',
  'REVISION_REQUESTED',
  'APPROVED',
  'REJECTED',
  'EXPIRED',
];

const quotationItemSchema = new mongoose.Schema(
  {
    itemName: { type: String, required: true, trim: true },
    category: { type: String, default: 'General', trim: true },
    vendorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', default: null },
    vendorCost: { type: Number, default: 0, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
    unit: { type: String, default: 'unit', trim: true },
    unitPrice: { type: Number, required: true, min: 0 },
    subtotal: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const quotationVersionSchema = new mongoose.Schema(
  {
    versionNumber: { type: Number, required: true, min: 1 },
    title: { type: String, required: true, trim: true },
    items: { type: [quotationItemSchema], default: [] },
    subtotal: { type: Number, required: true, min: 0 },
    vendorCostTotal: { type: Number, default: 0, min: 0 },
    platformFee: { type: Number, default: 0, min: 0 },
    discount: { type: Number, default: 0, min: 0 },
    taxes: { type: Number, default: 0, min: 0 },
    additionalCharges: { type: Number, default: 0, min: 0 },
    grandTotal: { type: Number, required: true, min: 0 },
    exclusions: { type: [String], default: [] },
    termsAndConditions: { type: String, default: '' },
    validUntil: { type: Date, default: null },
    notes: { type: String, default: '' },
    isLockedApproved: { type: Boolean, default: false },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const quotationSchema = new mongoose.Schema(
  {
    quotationNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    enquiryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Enquiry',
      default: null,
      index: true,
    },
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
      index: true,
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    currentVersion: { type: Number, default: 1, min: 1 },
    status: {
      type: String,
      enum: QUOTATION_STATUSES,
      default: 'DRAFT',
      index: true,
    },
    versions: {
      type: [quotationVersionSchema],
      default: [],
    },
    vendorQuotations: {
      type: [
        {
          vendorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', required: true },
          vendorName: { type: String, trim: true },
          category: { type: String, trim: true },
          quotedAmount: { type: Number, required: true, min: 0 },
          notes: { type: String, default: '' },
          status: {
            type: String,
            enum: ['SUBMITTED', 'ACCEPTED', 'REJECTED'],
            default: 'SUBMITTED',
          },
          submittedAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
    customerResponse: {
      decision: { type: String, enum: ['APPROVED', 'REJECTED', 'REVISION_REQUESTED', null], default: null },
      comment: { type: String, default: '' },
      respondedAt: { type: Date, default: null },
      respondedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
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

quotationSchema.index({ eventId: 1, currentVersion: -1 });

export const Quotation =
  mongoose.models.Quotation || mongoose.model('Quotation', quotationSchema);
export default Quotation;
