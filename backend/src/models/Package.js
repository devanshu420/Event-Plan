import mongoose from 'mongoose';

const packageSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 140 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    tier: {
      type: String,
      enum: ['Essential', 'Classic', 'Premium', 'Luxury', 'Micro / Village Wedding', 'Custom'],
      required: true,
      index: true,
    },
    eventType: {
      type: String,
      required: true,
      default: 'Wedding',
      index: true,
    },
    designedFor: { type: String, default: '', trim: true },
    illustrativePriceBand: { type: String, required: true, trim: true },
    indicativeBasePrice: { type: Number, required: true, min: 0 },
    includedGuestCount: { type: Number, required: true, min: 1 },
    additionalGuestPerPersonRate: { type: Number, default: 0, min: 0 },
    numberOfFunctions: { type: Number, default: 1, min: 1 },
    eventDuration: { type: String, default: '1 Day' },
    venueInclusion: { type: String, default: 'To be confirmed' },
    tentArea: { type: String, default: 'Not specified' },
    stageDimensions: { type: String, default: 'Not specified' },
    furnitureQuantities: { type: String, default: 'Not specified' },
    decorationSpec: { type: String, default: 'To be confirmed' },
    menuDishCount: { type: String, default: 'To be confirmed' },
    foodServingFormat: { type: String, default: 'Buffet' },
    cateringTeam: { type: String, default: 'To be confirmed' },
    serviceStaffCount: { type: String, default: 'To be confirmed' },
    vehiclesSpec: { type: String, default: 'Not included' },
    travelDistanceDuration: { type: String, default: 'Not included' },
    photographyVideoInclusion: { type: String, default: 'Not included' },
    accommodationInclusion: { type: String, default: 'Not included' },
    transportationInclusion: { type: String, default: 'Not included' },
    powerBackup: { type: String, default: 'To be confirmed' },
    toiletsAndWater: { type: String, default: 'To be confirmed' },
    cleaningAndSecurity: { type: String, default: 'To be confirmed' },
    taxesNote: { type: String, default: 'Applicable GST extra as per actuals' },
    travelChargesNote: { type: String, default: 'Outstation travel billed at actuals' },
    overtimeChargesNote: { type: String, default: 'Post-curfew hours billed per vendor agreement' },
    damageDepositNote: { type: String, default: 'Refundable security deposit if required by venue' },
    cancellationPolicy: { type: String, default: 'As per confirmed vendor and venue milestones' },
    weatherContingency: { type: String, default: 'Waterproof backup canopy recommended for open lawns' },
    validityDate: { type: String, default: 'Indicative package · valid for 30 days on quotation' },
    inclusions: { type: [String], default: [] },
    exclusions: { type: [String], default: [] },
    images: { type: [String], default: [] },
    isDemo: { type: Boolean, default: true },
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

export const Package = mongoose.models.Package || mongoose.model('Package', packageSchema);
export default Package;
