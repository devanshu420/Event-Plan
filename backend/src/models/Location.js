import mongoose from 'mongoose';

const locationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    district: { type: String, default: 'Jalaun', trim: true, index: true },
    state: { type: String, default: 'Uttar Pradesh', trim: true },
    isPrimary: { type: Boolean, default: false },
    displayOrder: { type: Number, default: 1 },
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

locationSchema.index({ isActive: 1, displayOrder: 1 });

export const Location =
  mongoose.models.Location || mongoose.model('Location', locationSchema);
export default Location;
