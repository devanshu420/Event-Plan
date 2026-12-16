import mongoose from 'mongoose';

export const FUNCTION_TYPES = [
  'Engagement',
  'Haldi',
  'Mehendi',
  'Sangeet',
  'Wedding',
  'Reception',
  'Birthday',
  'Conference',
  'Other',
];

const eventFunctionSchema = new mongoose.Schema(
  {
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
      index: true,
    },
    functionType: {
      type: String,
      enum: FUNCTION_TYPES,
      required: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    date: { type: String, required: true, trim: true, index: true }, // YYYY-MM-DD
    startTime: { type: String, default: '18:00', trim: true },
    endTime: { type: String, default: '23:00', trim: true },
    slot: {
      type: String,
      enum: ['FULL_DAY', 'MORNING', 'EVENING'],
      default: 'EVENING',
    },
    venueId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Venue',
      default: null,
      index: true,
    },
    customVenueName: { type: String, default: '', trim: true },
    guestCount: { type: Number, required: true, min: 1, max: 50000 },
    menuId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Menu',
      default: null,
    },
    services: { type: [String], default: [] },
    assignedVendors: {
      type: [
        {
          vendorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', required: true },
          serviceCategory: { type: String, trim: true },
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
    staffAssigned: {
      type: [
        {
          name: { type: String, trim: true },
          role: { type: String, trim: true },
          phone: { type: String, trim: true },
        },
      ],
      default: [],
    },
    runSheet: {
      type: [
        {
          time: { type: String, required: true, trim: true },
          activity: { type: String, required: true, trim: true },
          owner: { type: String, default: 'Event Lead', trim: true },
          notes: { type: String, default: '' },
        },
      ],
      default: [],
    },
    requirements: { type: String, default: '', maxlength: 2000 },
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

eventFunctionSchema.index({ eventId: 1, date: 1 });
eventFunctionSchema.index({ venueId: 1, date: 1 });

export const EventFunction =
  mongoose.models.EventFunction || mongoose.model('EventFunction', eventFunctionSchema);
export default EventFunction;
