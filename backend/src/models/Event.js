import mongoose from 'mongoose';

export const BOOKING_STATUSES = [
  'INQUIRY',
  'QUOTED',
  'PENDING_CONFIRMATION',
  'CONFIRMED',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
];

export const PAYMENT_STATUSES = ['UNPAID', 'PARTIALLY_PAID', 'PAID', 'REFUNDED'];

const eventSchema = new mongoose.Schema(
  {
    eventCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    enquiryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Enquiry',
      default: null,
      index: true,
    },
    eventName: {
      type: String,
      required: [true, 'Event name is required'],
      trim: true,
      maxlength: 160,
    },
    eventType: {
      type: String,
      required: true,
      enum: [
        'Wedding',
        'Engagement',
        'Birthday',
        'Anniversary',
        'Reception',
        'Baby Shower',
        'Corporate Event',
        'Private Party',
        'Other Celebrations',
      ],
      index: true,
    },
    city: { type: String, required: true, default: 'Indore', trim: true, index: true },
    location: { type: String, default: '', trim: true },
    preferredDates: {
      startDate: { type: Date, required: true, index: true },
      endDate: { type: Date, default: null },
      alternativeDate: { type: Date, default: null },
    },
    budget: { type: String, default: 'To be confirmed', trim: true },
    guestCount: { type: Number, required: true, min: 1, max: 50000 },
    numberOfFunctions: { type: Number, default: 1, min: 1, max: 20 },
    selectedServices: { type: [String], default: [] },
    selectedPackageId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Package',
      default: null,
    },
    activeQuotationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Quotation',
      default: null,
    },
    assignedManagerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    assignedVendors: {
      type: [
        {
          vendorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', required: true },
          category: { type: String, trim: true },
          status: {
            type: String,
            enum: ['ASSIGNED', 'ACCEPTED', 'REJECTED', 'COMPLETED'],
            default: 'ASSIGNED',
          },
          agreedCost: { type: Number, default: 0, min: 0 },
          notes: { type: String, default: '' },
        },
      ],
      default: [],
    },
    bookingStatus: {
      type: String,
      enum: BOOKING_STATUSES,
      default: 'INQUIRY',
      index: true,
    },
    paymentStatus: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: 'UNPAID',
      index: true,
    },
    statusHistory: {
      type: [
        {
          status: { type: String, required: true },
          changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
          reason: { type: String, default: '' },
          changedAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
    checklist: {
      type: [
        {
          title: { type: String, required: true, trim: true },
          category: { type: String, default: 'Planning', trim: true },
          owner: { type: String, default: 'Planning Team', trim: true },
          dueDate: { type: String, default: '' },
          done: { type: Boolean, default: false },
        },
      ],
      default: [],
    },
    documents: {
      type: [
        {
          title: { type: String, trim: true },
          url: { type: String, trim: true },
          category: { type: String, default: 'Document' },
          uploadedAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
    coverImage: { type: String, default: '', trim: true },
    coverImageFileId: { type: String, default: '', trim: true },
    gallery: {
      type: [
        {
          url: { type: String, required: true, trim: true },
          fileId: { type: String, default: '', trim: true },
          title: { type: String, default: '', trim: true },
          uploadedAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
    notes: { type: String, default: '', maxlength: 3000 },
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

eventSchema.index({ customerId: 1, bookingStatus: 1 });
eventSchema.index({ 'preferredDates.startDate': 1, bookingStatus: 1 });

export const Event = mongoose.models.Event || mongoose.model('Event', eventSchema);
export default Event;
