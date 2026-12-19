import mongoose from 'mongoose';

export const DEFAULT_WEDDING_FUNCTIONS = [
  {
    name: 'Roka / Engagement / Sagai',
    slug: 'roka-engagement-sagai',
    displayOrder: 1,
    description: 'Formal family commitment ceremony, ring exchange, and intimate couple celebration.',
    typicalServices: ['Venue & Accommodation', 'Decoration & Florists', 'Photography & Videography', 'Catering & Food Services'],
  },
  {
    name: 'Tilak / Shagun',
    slug: 'tilak-shagun',
    displayOrder: 2,
    description: 'Traditional blessing ritual welcoming the groom and exchanging ceremonial gifts.',
    typicalServices: ['Decoration & Florists', 'Catering & Food Services', 'Pandit, Rituals & Fireworks', 'Photography & Videography'],
  },
  {
    name: 'Haldi',
    slug: 'haldi',
    displayOrder: 3,
    description: 'Sunlit turmeric blessing ceremony with marigold florals, folk music, and daytime treats.',
    typicalServices: ['Decoration & Florists', 'Photography & Videography', 'Music & Entertainment', 'Mehendi & Traditional Artists'],
  },
  {
    name: 'Mehendi',
    slug: 'mehendi',
    displayOrder: 4,
    description: 'Artisan henna celebration with vibrant lounges, folk percussion, and live chaat counters.',
    typicalServices: ['Mehendi & Traditional Artists', 'Decoration & Florists', 'Catering & Food Services', 'Music & Entertainment'],
  },
  {
    name: 'Sangeet',
    slug: 'sangeet',
    displayOrder: 5,
    description: 'High-energy music and dance evening with concert lighting, stage production, and DJ.',
    typicalServices: ['Lighting & Production', 'Music & Entertainment', 'Decoration & Florists', 'Photography & Videography'],
  },
  {
    name: 'Matkor / Mandap / Traditional Rituals',
    slug: 'matkor-mandap-traditional-rituals',
    displayOrder: 6,
    description: 'Sacred pre-wedding earth, mandap, and regional family customs conducted with Vedic rituals.',
    typicalServices: ['Pandit, Rituals & Fireworks', 'Tent, Pandal & Rentals', 'Decoration & Florists', 'Catering & Food Services'],
  },
  {
    name: 'Ghurchadhi / Baraat',
    slug: 'ghurchadhi-baraat',
    displayOrder: 7,
    description: 'Ceremonial groom procession featuring ghodi, vintage cars, dhol players, and lighting.',
    typicalServices: ['Transportation & Baraat Fleet', 'Music & Entertainment', 'Lighting & Production', 'Photography & Videography'],
  },
  {
    name: 'Jaimala / Varmala',
    slug: 'jaimala-varmala',
    displayOrder: 8,
    description: 'Grand stage garland exchange framed by architectural floral backdrops and cold pyro.',
    typicalServices: ['Decoration & Florists', 'Lighting & Production', 'Pandit, Rituals & Fireworks', 'Photography & Videography'],
  },
  {
    name: 'Wedding / Pheras',
    slug: 'wedding-pheras',
    displayOrder: 9,
    description: 'Sacred wedding ceremony beneath the mandap with complete hospitality and guest dining.',
    typicalServices: ['Venue & Accommodation', 'Decoration & Florists', 'Catering & Food Services', 'Waiter & Hospitality Staff', 'Pandit, Rituals & Fireworks'],
  },
  {
    name: 'Reception',
    slug: 'reception',
    displayOrder: 10,
    description: 'Evening banquet welcoming guests with formal stage styling, live music, and multi-course dining.',
    typicalServices: ['Venue & Accommodation', 'Catering & Food Services', 'Lighting & Production', 'Photography & Videography'],
  },
  {
    name: 'Vidaai / Doli',
    slug: 'vidaai-doli',
    displayOrder: 11,
    description: 'Emotional farewell ceremony with decorated bridal departure vehicles and family coordination.',
    typicalServices: ['Transportation & Baraat Fleet', 'Photography & Videography', 'Wedding Planning & Management'],
  },
  {
    name: 'Griha Pravesh',
    slug: 'griha-pravesh',
    displayOrder: 12,
    description: 'Warm welcoming ritual at the bride and groom’s home with floral entrance and family sweets.',
    typicalServices: ['Decoration & Florists', 'Pandit, Rituals & Fireworks', 'Catering & Food Services', 'Photography & Videography'],
  },
];

const weddingFunctionSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, default: '', trim: true },
    image: { type: String, default: '', trim: true },
    imageFileId: { type: String, default: '', trim: true },
    typicalServices: { type: [String], default: [] },
    displayOrder: { type: Number, default: 0 },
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

weddingFunctionSchema.index({ isActive: 1, displayOrder: 1 });

export const WeddingFunction =
  mongoose.models.WeddingFunction || mongoose.model('WeddingFunction', weddingFunctionSchema);
export default WeddingFunction;
