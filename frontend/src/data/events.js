import { MEDIA } from './media';

export const EVENT_STORIES = [
  { id: 'weddings', label: 'Weddings', path: '/events/weddings', image: MEDIA.heroWedding },
  { id: 'birthdays', label: 'Birthdays', path: '/events/birthdays', image: MEDIA.birthdaySoiree },
  { id: 'engagements', label: 'Engagements', path: '/events/engagements', image: MEDIA.intimateDinner },
  { id: 'anniversaries', label: 'Anniversaries', path: '/events/anniversaries', image: MEDIA.intimateDinner },
  { id: 'baby-showers', label: 'Baby Showers', path: '/events/baby-showers', image: MEDIA.haldiFloral },
  { id: 'corporate', label: 'Corporate Events', path: '/events/corporate', image: MEDIA.corporateGala },
];

export const TRENDING_EVENTS = [
  {
    id: 'royal-wedding-celebration',
    title: 'Royal Wedding Celebration',
    category: 'Weddings',
    categorySlug: 'weddings',
    description: 'Sandstone courtyard mandap draped in ivory linen, brass lanterns, and jasmine garlands at dusk.',
    location: 'Orai, Jalaun, Uttar Pradesh',
    image: MEDIA.heroWedding,
    aspect: 'tall',
    guestRange: '300–600 guests',
  },
  {
    id: 'minimal-floral-wedding',
    title: 'Minimal Floral Wedding',
    category: 'Weddings',
    categorySlug: 'weddings',
    description: 'Sun-dappled open-air ceremony framed by organic white blooms, cane lounges, and neutral linen.',
    location: 'Konch, Jalaun, Uttar Pradesh',
    image: MEDIA.intimateDinner,
    aspect: 'standard',
    guestRange: '120–250 guests',
  },
  {
    id: 'luxury-birthday-setup',
    title: 'Luxury Birthday Setup',
    category: 'Birthdays',
    categorySlug: 'birthdays',
    description: 'Sunlit conservatory gathering with botanical floral arches, sculptural cake plinth, and curated grazing tables.',
    location: 'Orai, Jalaun, Uttar Pradesh',
    image: MEDIA.birthdaySoiree,
    aspect: 'standard',
    guestRange: '40–100 guests',
  },
  {
    id: 'outdoor-engagement',
    title: 'Outdoor Engagement',
    category: 'Engagements',
    categorySlug: 'engagements',
    description: 'Twilight courtyard ring ceremony with tapered beeswax candles, warm fairy lights, and seated family dinner.',
    location: 'Ait, Jalaun, Uttar Pradesh',
    image: MEDIA.intimateDinner,
    aspect: 'tall',
    guestRange: '100–220 guests',
  },
  {
    id: 'elegant-anniversary-dinner',
    title: 'Elegant Anniversary Dinner',
    category: 'Anniversaries',
    categorySlug: 'anniversaries',
    description: 'Private garden long-table supper with heirloom brass candlesticks, acoustic strings, and five-course service.',
    location: 'Jalaun, Uttar Pradesh',
    image: MEDIA.cateringTable,
    aspect: 'standard',
    guestRange: '20–60 guests',
  },
  {
    id: 'modern-corporate-gala',
    title: 'Modern Corporate Gala',
    category: 'Corporate Events',
    categorySlug: 'corporate',
    description: 'Contemporary awards evening featuring architectural stage design, crisp ivory banquets, and end-to-end AV.',
    location: 'Konch, Jalaun, Uttar Pradesh',
    image: MEDIA.corporateGala,
    aspect: 'standard',
    guestRange: '150–450 guests',
  },
  {
    id: 'dreamy-haldi-decoration',
    title: 'Dreamy Haldi Decoration',
    category: 'Weddings',
    categorySlug: 'weddings',
    description: 'Cascading marigold and mogra drapes, hammered brass urlis with floating petals, and courtyard folk percussion.',
    location: 'Ait, Jalaun, Uttar Pradesh',
    image: MEDIA.haldiFloral,
    aspect: 'tall',
    guestRange: '80–180 guests',
  },
  {
    id: 'premium-reception-setup',
    title: 'Premium Reception Setup',
    category: 'Weddings',
    categorySlug: 'weddings',
    description: 'Candlelit heritage banquet with bespoke floral chandeliers, live regional counters, and dedicated hospitality hosts.',
    location: 'Orai, Jalaun, Uttar Pradesh',
    image: MEDIA.heroWedding,
    aspect: 'standard',
    guestRange: '250–500 guests',
  },
];

export const INSPIRATION_COLLECTIONS = [
  {
    id: 'dream-wedding-ideas',
    title: 'Dream Wedding Ideas',
    subtitle: 'Heritage courtyards, ivory mandaps, and multi-day wedding rituals.',
    categorySlug: 'weddings',
    image: MEDIA.heroWedding,
    itemCount: '18 looks',
  },
  {
    id: 'understated-luxury',
    title: 'Understated Luxury',
    subtitle: 'Quiet palettes, candlelight, and refined hospitality without excess.',
    categorySlug: 'anniversaries',
    image: MEDIA.intimateDinner,
    itemCount: '12 looks',
  },
  {
    id: 'floral-decoration-inspiration',
    title: 'Floral Decoration Inspiration',
    subtitle: 'Marigold cascades, mogra garlands, and seasonal white garden florals.',
    categorySlug: 'weddings',
    image: MEDIA.haldiFloral,
    itemCount: '16 looks',
  },
  {
    id: 'birthday-themes',
    title: 'Birthday Themes',
    subtitle: 'Boutique milestone soirées, first birthdays, and conservatory luncheons.',
    categorySlug: 'birthdays',
    image: MEDIA.birthdaySoiree,
    itemCount: '14 looks',
  },
  {
    id: 'intimate-celebrations',
    title: 'Intimate Celebrations',
    subtitle: 'Thoughtfully hosted gatherings for 25 to 90 close family and friends.',
    categorySlug: 'engagements',
    image: MEDIA.cateringTable,
    itemCount: '10 looks',
  },
  {
    id: 'outdoor-event-ideas',
    title: 'Outdoor Event Ideas',
    subtitle: 'Garden lawns, open-sky courtyards, and twilight dining under Orai skies.',
    categorySlug: 'corporate',
    image: MEDIA.corporateGala,
    itemCount: '15 looks',
  },
];

export const EVENT_CATEGORY_CONFIG = {
  weddings: {
    slug: 'weddings',
    name: 'Weddings',
    eventTypeValue: 'Wedding',
    headline: 'Timeless Weddings, Thoughtfully Managed in Orai.',
    subtitle:
      'From sunlit Haldi mornings to twilight pheras and grand receptions, one dedicated Utsava planning team coordinates every detail.',
    heroImage: MEDIA.heroWedding,
    subFunctionsTitle: 'Wedding Functions We Curate',
    subFunctions: [
      {
        title: 'Haldi',
        description: 'Sunlit courtyards, cascading marigolds, brass urlis, and relaxed family seating.',
        image: MEDIA.haldiFloral,
      },
      {
        title: 'Mehendi',
        description: 'Shaded cane lounges, artisan mehendi artists, folk ensembles, and refreshing regional counters.',
        image: MEDIA.cateringTable,
      },
      {
        title: 'Sangeet',
        description: 'Architectural lighting, concert-grade acoustics, curated playlists, and seamless stage choreography.',
        image: MEDIA.corporateGala,
      },
      {
        title: 'Reception',
        description: 'Candlelit banquets, tailored floral tablescapes, and attentive guest hospitality.',
        image: MEDIA.intimateDinner,
      },
    ],
    featuredServices: ['Venues', 'Decoration', 'Catering', 'Photography', 'Makeup', 'Event Management'],
    packages: [
      {
        name: 'Intimate Rituals',
        scope: 'Single-day ceremony & dining for up to 150 guests',
        highlights: 'Venue shortlisting · Floral mandap design · Curated catering coordination · On-site lead planner',
      },
      {
        name: 'Complete Two-Day Wedding',
        scope: 'Haldi, Mehendi, Sangeet & Wedding Reception',
        highlights: 'Full creative direction · Multi-vendor coordination · Guest logistics & hospitality desk · Run-of-show management',
      },
      {
        name: 'Destination & Heritage',
        scope: 'Multi-day celebrations across Orai & Uttar Pradesh heritage properties',
        highlights: 'Property negotiation · Rooming & airport transfers · Custom production & decor · Dedicated 4-person team',
      },
    ],
    ctaLabel: 'Start Wedding Enquiry',
  },
  birthdays: {
    slug: 'birthdays',
    name: 'Birthdays',
    eventTypeValue: 'Birthday',
    headline: 'Warm, Memorable Birthday Gatherings for Every Milestone.',
    subtitle:
      'Whether it is a joyful first birthday, a creative kids celebration, or an intimate 40th evening, we handle decor, venues, cakes, and hosting.',
    heroImage: MEDIA.birthdaySoiree,
    subFunctionsTitle: 'Birthday Formats & Themes',
    subFunctions: [
      {
        title: "Kids' Birthday Themes",
        description: 'Playful storybook setups, interactive art corners, safe activity hosts, and custom treats.',
        image: MEDIA.birthdaySoiree,
      },
      {
        title: 'First Birthday Inspiration',
        description: 'Soft botanical backdrops, keepsake photo corners, and relaxed family brunch menus.',
        image: MEDIA.haldiFloral,
      },
      {
        title: 'Adult & Milestone Birthdays',
        description: 'Candlelit terrace soirées, live acoustic sets, signature mocktail bars, and artisanal cakes.',
        image: MEDIA.intimateDinner,
      },
      {
        title: 'Surprise Parties',
        description: 'Discreet guest coordination, rapid venue styling, and photography ready for the reveal.',
        image: MEDIA.cateringTable,
      },
    ],
    featuredServices: ['Venues', 'Decoration', 'Catering', 'Photography', 'Entertainment'],
    packages: [
      {
        name: 'Home & Terrace Styling',
        scope: 'Decor, custom cake & photography for 25–60 guests',
        highlights: 'Custom backdrop & floral styling · Artisan tiered cake · Candid photographer · Setup & teardown',
      },
      {
        name: 'Complete Milestone Soirée',
        scope: 'Boutique venue, dining, entertainment & coordination',
        highlights: 'Orai venue booking support · Curated menu & live stations · Acoustic or DJ hosting · Dedicated coordinator',
      },
    ],
    ctaLabel: 'Plan a Birthday Celebration',
  },
  anniversaries: {
    slug: 'anniversaries',
    name: 'Anniversaries',
    eventTypeValue: 'Anniversary',
    headline: 'Intimate Anniversaries & Candlelit Family Dinners.',
    subtitle:
      'Celebrate years together with unhurried dining, soft candlelight, thoughtful florals, and effortless behind-the-scenes hosting.',
    heroImage: MEDIA.intimateDinner,
    subFunctionsTitle: 'Anniversary Experiences',
    subFunctions: [
      {
        title: 'Romantic Candlelit Dinners',
        description: 'Private garden tables, tapered beeswax candles, handwritten menus, and live strings.',
        image: MEDIA.intimateDinner,
      },
      {
        title: 'Silver & Golden Milestones',
        description: 'Multi-generational family receptions with memory galleries, toasts, and regional cuisine.',
        image: MEDIA.heroWedding,
      },
      {
        title: 'Surprise Celebrations',
        description: 'Curated home or boutique hotel transformations timed around your partner’s arrival.',
        image: MEDIA.birthdaySoiree,
      },
      {
        title: 'Portrait & Keepsake Shoots',
        description: 'Unobtrusive editorial photography capturing genuine family conversations and toasts.',
        image: MEDIA.cateringTable,
      },
    ],
    featuredServices: ['Venues', 'Decoration', 'Catering', 'Photography', 'Entertainment'],
    packages: [
      {
        name: 'Private Table Styling',
        scope: 'Intimate dinner for 2 to 24 guests',
        highlights: 'Floral tablescape & candlelight · Curated multi-course dining · Keepsake photography',
      },
      {
        name: 'Family Milestone Evening',
        scope: 'Hosted celebration for 40 to 150 guests',
        highlights: 'Venue shortlisting · Full floral decor · Live music & anchor · Complete guest hospitality',
      },
    ],
    ctaLabel: 'Plan an Anniversary',
  },
  engagements: {
    slug: 'engagements',
    name: 'Engagements',
    eventTypeValue: 'Engagement',
    headline: 'Refined Ring Ceremonies & Couple Celebrations.',
    subtitle:
      'Set the tone for your wedding journey with architectural floral stages, warm hospitality, and cohesive visual styling.',
    heroImage: MEDIA.intimateDinner,
    subFunctionsTitle: 'Engagement Highlights',
    subFunctions: [
      {
        title: 'Ring Ceremony Stage',
        description: 'Minimal ivory and champagne floral installations crafted for unforgettable photographs.',
        image: MEDIA.heroWedding,
      },
      {
        title: 'Couple Sundowner',
        description: 'Open-lawn twilight cocktails, grazing boards, and acoustic indie bands.',
        image: MEDIA.intimateDinner,
      },
      {
        title: 'Traditional Roka & Tilak',
        description: 'Warm heritage decor with brass accents, mogra garlands, and regional Malwa delicacies.',
        image: MEDIA.haldiFloral,
      },
      {
        title: 'Family Dinner & Photography',
        description: 'Editorial portrait sessions paired with seamless dining service for both families.',
        image: MEDIA.cateringTable,
      },
    ],
    featuredServices: ['Venues', 'Decoration', 'Photography', 'Catering', 'Makeup'],
    packages: [
      {
        name: 'Intimate Roka & Ring Ceremony',
        scope: '40–120 guests in boutique indoor or courtyard venues',
        highlights: 'Floral stage & welcome styling · Couple portrait photography · Curated banquet menu',
      },
      {
        name: 'Grand Engagement Soirée',
        scope: '150–350 guests with full production & hospitality',
        highlights: 'Lawn or ballroom curation · Lighting & live band · Makeup & styling coordination · On-site planning leads',
      },
    ],
    ctaLabel: 'Plan Your Engagement',
  },
  'baby-showers': {
    slug: 'baby-showers',
    name: 'Baby Showers',
    eventTypeValue: 'Baby Shower',
    headline: 'Gentle, Joyful Baby Showers & Godh Bharai Gatherings.',
    subtitle:
      'Blend cherished family traditions with airy modern styling, comfortable seating, and warm daytime hospitality.',
    heroImage: MEDIA.haldiFloral,
    subFunctionsTitle: 'Baby Shower Styles',
    subFunctions: [
      {
        title: 'Traditional Godh Bharai',
        description: 'Fresh jasmine and marigold accents, comfortable swing seating, and traditional sweets.',
        image: MEDIA.haldiFloral,
      },
      {
        title: 'Modern Botanical Brunch',
        description: 'Sunlit linen tables, pastel florals, artisanal dessert tables, and Polaroid guestbooks.',
        image: MEDIA.birthdaySoiree,
      },
      {
        title: 'Intimate Home Celebrations',
        description: 'Thoughtful spatial styling that transforms living rooms and verandas effortlessly.',
        image: MEDIA.intimateDinner,
      },
      {
        title: 'Maternity & Family Keepsakes',
        description: 'Soft natural-light photography capturing warm moments without tiring the parents-to-be.',
        image: MEDIA.cateringTable,
      },
    ],
    featuredServices: ['Decoration', 'Catering', 'Photography', 'Venues'],
    packages: [
      {
        name: 'Daytime Brunch & Styling',
        scope: '30–90 guests at home or a sunlit Orai venue',
        highlights: 'Custom seating backdrop · Curated brunch & dessert counter · Natural-light photographer',
      },
    ],
    ctaLabel: 'Plan a Baby Shower',
  },
  corporate: {
    slug: 'corporate',
    name: 'Corporate Events',
    eventTypeValue: 'Corporate',
    headline: 'Polished Corporate Gatherings, Launches & Conferences.',
    subtitle:
      'Single-point accountability for Orai businesses hosting leadership summits, product reveals, annual functions, and award evenings.',
    heroImage: MEDIA.corporateGala,
    subFunctionsTitle: 'Corporate Formats',
    subFunctions: [
      {
        title: 'Conferences & Offsites',
        description: 'Structured registration desks, crisp stage branding, breakout hospitality, and punctual schedules.',
        image: MEDIA.corporateGala,
      },
      {
        title: 'Product Launches',
        description: 'Dramatic reveal lighting, media zones, custom fabrication, and curated guest experiences.',
        image: MEDIA.intimateDinner,
      },
      {
        title: 'Annual Functions & Awards',
        description: 'Grand ballroom dining, LED backdrops, sound engineering, and professional emcees.',
        image: MEDIA.corporateGala,
      },
      {
        title: 'Executive Dinners',
        description: 'Private dining rooms, bespoke menus, and discreet hospitality for key clients and partners.',
        image: MEDIA.cateringTable,
      },
    ],
    featuredServices: ['Venues', 'Catering', 'Entertainment', 'Photography', 'Transportation', 'Event Management'],
    packages: [
      {
        name: 'Conference & Townhall',
        scope: 'Full AV, stage design, catering & guest logistics',
        highlights: 'Ballroom sourcing · Stage, audio & LED production · Delegate hospitality · Single-invoice billing',
      },
      {
        name: 'Annual Gala & Retainer',
        scope: 'End-to-end annual corporate event management',
        highlights: 'Creative theme & branding · Entertainment & emcee · VIP transfers · Dedicated corporate account lead',
      },
    ],
    ctaLabel: 'Submit Corporate Brief',
  },
  'private-parties': {
    slug: 'private-parties',
    name: 'Private Parties',
    eventTypeValue: 'Private Party',
    headline: 'Effortless Private Parties & House Gatherings.',
    subtitle:
      'Host friends and family with curated dining, lighting, bar styling, and music while our team handles setup and cleanup.',
    heroImage: MEDIA.cateringTable,
    subFunctionsTitle: 'Private Gathering Ideas',
    subFunctions: [
      {
        title: 'House & Terrace Soirées',
        description: 'Ambient lighting, lounge seating rentals, curated playlists, and live culinary stations.',
        image: MEDIA.cateringTable,
      },
      {
        title: 'Festive & Cultural Evenings',
        description: 'Diwali, Holi, and seasonal family gatherings styled with traditional warmth.',
        image: MEDIA.haldiFloral,
      },
      {
        title: 'Cocktail & Acoustic Nights',
        description: 'Boutique mocktail & bar setups paired with acoustic duo performances.',
        image: MEDIA.intimateDinner,
      },
      {
        title: 'Community Celebrations',
        description: 'Organised logistics, permissions coordination, and smooth crowd hospitality.',
        image: MEDIA.corporateGala,
      },
    ],
    featuredServices: ['Catering', 'Decoration', 'Entertainment', 'Event Management'],
    packages: [
      {
        name: 'Turnkey House Hosting',
        scope: '20–80 guests with styling, catering & staff',
        highlights: 'Warm lighting & florals · Curated menu & service staff · Post-event reset',
      },
    ],
    ctaLabel: 'Plan a Private Gathering',
  },
};
