import mongoose from 'mongoose';

const customerProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    preferredCity: {
      type: String,
      default: 'Indore',
      trim: true,
    },
    addresses: {
      type: [
        {
          label: { type: String, trim: true, default: 'Home' },
          line1: { type: String, trim: true, default: '' },
          area: { type: String, trim: true, default: '' },
          city: { type: String, trim: true, default: 'Indore' },
          state: { type: String, trim: true, default: 'Madhya Pradesh' },
          postalCode: { type: String, trim: true, default: '' },
        },
      ],
      default: [],
    },
    dietaryPreferences: {
      type: [String],
      default: [],
    },
    notes: {
      type: String,
      default: '',
      maxlength: 1000,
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

export const CustomerProfile =
  mongoose.models.CustomerProfile || mongoose.model('CustomerProfile', customerProfileSchema);
export default CustomerProfile;
