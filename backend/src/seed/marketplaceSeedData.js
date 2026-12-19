import VendorCategory, { MAIN_VENDOR_CATEGORIES } from '../models/VendorCategory.js';
import WeddingFunction, { DEFAULT_WEDDING_FUNCTIONS } from '../models/WeddingFunction.js';
import Location from '../models/Location.js';
import HomepageBanner from '../models/HomepageBanner.js';
import HomepageSection from '../models/HomepageSection.js';
import EventCollection from '../models/EventCollection.js';
import Vendor from '../models/Vendor.js';
import VendorListing from '../models/VendorListing.js';
import VendorFunctionMapping from '../models/VendorFunctionMapping.js';

export const DEMO_IMAGES = {
  royalWedding: '/src/assets/images/hero_royal_wedding_1797332416057.jpg',
  haldiFloral: '/src/assets/images/event_haldi_floral_1797332414347.jpg',
  catering: '/src/assets/images/service_catering_table_1797332419247.jpg',
  intimateDinner: '/src/assets/images/event_intimate_dinner_1797332415782.jpg',
  birthday: '/src/assets/images/event_birthday_soiree_1797332420149.jpg',
  corporate: '/src/assets/images/event_corporate_gala_1797332418153.jpg',
};

const CATEGORY_IMAGE_MAP = {
  'venue-accommodation': DEMO_IMAGES.royalWedding,
  'catering-food-services': DEMO_IMAGES.catering,
  'decoration-florists': DEMO_IMAGES.haldiFloral,
  'lighting-production': DEMO_IMAGES.corporate,
  'photography-videography': DEMO_IMAGES.intimateDinner,
  'music-entertainment': DEMO_IMAGES.corporate,
  'wedding-planning-management': DEMO_IMAGES.intimateDinner,
  'waiter-hospitality-staff': DEMO_IMAGES.catering,
  'tent-pandal-rentals': DEMO_IMAGES.royalWedding,
  'bridal-makeup-styling': DEMO_IMAGES.birthday,
  'mehendi-traditional-artists': DEMO_IMAGES.haldiFloral,
  'transportation-baraat-fleet': DEMO_IMAGES.royalWedding,
  'invitations-gifts-trousseau': DEMO_IMAGES.birthday,
  'pandit-rituals-fireworks': DEMO_IMAGES.haldiFloral,
};

const FUNCTION_IMAGE_MAP = {
  'roka-engagement-sagai': DEMO_IMAGES.intimateDinner,
  'tilak-shagun': DEMO_IMAGES.catering,
  haldi: DEMO_IMAGES.haldiFloral,
  mehendi: DEMO_IMAGES.haldiFloral,
  sangeet: DEMO_IMAGES.corporate,
  'matkor-mandap-traditional-rituals': DEMO_IMAGES.royalWedding,
  'ghurchadhi-baraat': DEMO_IMAGES.royalWedding,
  'jaimala-varmala': DEMO_IMAGES.royalWedding,
  'wedding-pheras': DEMO_IMAGES.royalWedding,
  reception: DEMO_IMAGES.intimateDinner,
  'vidaai-doli': DEMO_IMAGES.intimateDinner,
  'griha-pravesh': DEMO_IMAGES.birthday,
};

export async function seedMarketplaceTaxonomyAndContent() {
  // 1. Seed 14 Main Vendor Categories + Subcategories (Idempotent)
  const categoryMap = new Map();

  for (let i = 0; i < MAIN_VENDOR_CATEGORIES.length; i += 1) {
    const main = MAIN_VENDOR_CATEGORIES[i];
    const parentDoc = await VendorCategory.findOneAndUpdate(
      { slug: main.slug },
      {
        $setOnInsert: {
          name: main.name,
          slug: main.slug,
          group: main.group,
          description: main.description,
          parentCategory: null,
          level: 1,
          image: CATEGORY_IMAGE_MAP[main.slug] || DEMO_IMAGES.royalWedding,
          icon: main.icon,
          isGroupOnly: Boolean(main.isGroupOnly),
          minTeamSize: main.minTeamSize || 1,
          isActive: true,
          isFeatured: Boolean(main.isFeatured),
          displayOrder: i + 1,
        },
      },
      { upsert: true, new: true }
    );
    categoryMap.set(main.slug, parentDoc);

    const subs = main.subcategories || [];
    for (let j = 0; j < subs.length; j += 1) {
      const sub = subs[j];
      const subDoc = await VendorCategory.findOneAndUpdate(
        { slug: sub.slug },
        {
          $setOnInsert: {
            name: sub.name,
            slug: sub.slug,
            group: main.group,
            description: `${sub.name} under ${main.name}`,
            parentCategory: parentDoc._id,
            level: 2,
            image: CATEGORY_IMAGE_MAP[main.slug] || DEMO_IMAGES.royalWedding,
            icon: main.icon,
            isGroupOnly: Boolean(sub.isGroupOnly ?? main.isGroupOnly),
            minTeamSize: sub.minTeamSize || main.minTeamSize || 1,
            isActive: true,
            isFeatured: false,
            displayOrder: j + 1,
          },
        },
        { upsert: true, new: true }
      );
      categoryMap.set(sub.slug, subDoc);
    }
  }

  // 2. Seed 12 Wedding Functions (Idempotent)
  const functionMap = new Map();
  for (const fn of DEFAULT_WEDDING_FUNCTIONS) {
    const doc = await WeddingFunction.findOneAndUpdate(
      { slug: fn.slug },
      {
        $setOnInsert: {
          ...fn,
          image: FUNCTION_IMAGE_MAP[fn.slug] || DEMO_IMAGES.royalWedding,
          isActive: true,
        },
      },
      { upsert: true, new: true }
    );
    functionMap.set(fn.slug, doc);
  }

  // 3. Seed Locations (Orai, Konch, Jalaun, Ait)
  const defaultLocations = [
    { name: 'Orai', slug: 'orai', district: 'Jalaun', state: 'Uttar Pradesh', isPrimary: true, displayOrder: 1 },
    { name: 'Konch', slug: 'konch', district: 'Jalaun', state: 'Uttar Pradesh', isPrimary: false, displayOrder: 2 },
    { name: 'Jalaun', slug: 'jalaun', district: 'Jalaun', state: 'Uttar Pradesh', isPrimary: false, displayOrder: 3 },
    { name: 'Ait', slug: 'ait', district: 'Jalaun', state: 'Uttar Pradesh', isPrimary: false, displayOrder: 4 },
  ];
  for (const loc of defaultLocations) {
    await Location.updateOne({ slug: loc.slug }, { $setOnInsert: { ...loc, isActive: true } }, { upsert: true });
  }

  // 4. Seed Homepage Banners
  const banners = [
    {
      title: 'Make Every Celebration Unforgettable.',
      subtitle:
        'Plan weddings, family celebrations, and special events with the right venues, vendors, services, and expert coordination — all in one place.',
      kicker: 'Orai & Expanding Cities · Event & Wedding Platform',
      ctaLabel: 'Get a Quote / Start Planning',
      ctaLink: '/plan',
      secondaryCtaLabel: 'Packages',
      secondaryCtaLink: '/packages',
      placement: 'HERO',
      imageUrl: DEMO_IMAGES.royalWedding,
      displayOrder: 1,
      isActive: true,
    },
  ];
  for (const b of banners) {
    await HomepageBanner.updateOne({ title: b.title, placement: b.placement }, { $setOnInsert: b }, { upsert: true });
  }

  // 5. Seed Homepage Sections Configuration
  const sections = [
    {
      sectionKey: 'trending_events',
      kicker: 'Visual Discovery Feed',
      title: 'Trending Event Inspiration',
      subtitle: 'Save looks that resonate with your celebration style — our Orai planners turn saved ideas into customised proposals.',
      actionLabel: 'View All Events',
      actionTo: '/explore?tab=events',
      maxMobileItems: 4,
      maxDesktopItems: 8,
      displayOrder: 1,
      isVisible: true,
    },
    {
      sectionKey: 'services',
      kicker: 'Single-Point Coordination',
      title: 'Explore Vendor Categories',
      subtitle: 'From heritage Orai lawns to floral architecture, catering, lighting, and full execution — discover verified specialists.',
      actionLabel: 'View All Categories',
      actionTo: '/explore?tab=services',
      maxMobileItems: 4,
      maxDesktopItems: 7,
      displayOrder: 2,
      isVisible: true,
    },
    {
      sectionKey: 'popular_near_orai',
      kicker: 'Orai Local Discovery',
      title: 'Popular Near Orai',
      subtitle: 'Approved venues and service partners serving Orai, Konch, Jalaun, and Ait.',
      actionLabel: 'View All Partners',
      actionTo: '/vendors',
      maxMobileItems: 4,
      maxDesktopItems: 6,
      displayOrder: 3,
      isVisible: true,
    },
    {
      sectionKey: 'featured_vendors',
      kicker: 'Curated Marketplace',
      title: 'Featured & Top-Rated Vendors',
      subtitle: 'Verified wedding businesses selected by our curation desk and backed by genuine customer reviews.',
      actionLabel: 'Browse Marketplace',
      actionTo: '/vendors',
      maxMobileItems: 4,
      maxDesktopItems: 6,
      displayOrder: 4,
      isVisible: true,
    },
    {
      sectionKey: 'collections',
      kicker: 'Curated Moodboards',
      title: 'Event Inspiration Collections',
      subtitle: 'Editorial themes curated by our Orai design desk to help families and hosts articulate their vision effortlessly.',
      actionLabel: 'View All Collections',
      actionTo: '/explore?tab=collections',
      maxMobileItems: 4,
      maxDesktopItems: 6,
      displayOrder: 5,
      isVisible: true,
    },
  ];
  for (const sec of sections) {
    await HomepageSection.updateOne({ sectionKey: sec.sectionKey }, { $setOnInsert: sec }, { upsert: true });
  }

  // 6. Seed Event Stories, Trending Events & Inspiration Collections
  const collectionDocs = [
    // Stories
    { slug: 'story-weddings', kind: 'STORY', title: 'Weddings', categorySlug: 'weddings', path: '/events/weddings', imageUrl: DEMO_IMAGES.royalWedding, displayOrder: 1, isFeatured: true },
    { slug: 'story-birthdays', kind: 'STORY', title: 'Birthdays', categorySlug: 'birthdays', path: '/events/birthdays', imageUrl: DEMO_IMAGES.birthday, displayOrder: 2, isFeatured: true },
    { slug: 'story-engagements', kind: 'STORY', title: 'Engagements', categorySlug: 'engagements', path: '/events/engagements', imageUrl: DEMO_IMAGES.intimateDinner, displayOrder: 3, isFeatured: true },
    { slug: 'story-anniversaries', kind: 'STORY', title: 'Anniversaries', categorySlug: 'anniversaries', path: '/events/anniversaries', imageUrl: DEMO_IMAGES.intimateDinner, displayOrder: 4, isFeatured: true },
    { slug: 'story-baby-showers', kind: 'STORY', title: 'Baby Showers', categorySlug: 'baby-showers', path: '/events/baby-showers', imageUrl: DEMO_IMAGES.haldiFloral, displayOrder: 5, isFeatured: true },
    { slug: 'story-corporate', kind: 'STORY', title: 'Corporate Events', categorySlug: 'corporate', path: '/events/corporate', imageUrl: DEMO_IMAGES.corporate, displayOrder: 6, isFeatured: true },

    // Trending Events
    {
      slug: 'royal-wedding-celebration',
      kind: 'TRENDING_EVENT',
      title: 'Royal Wedding Celebration',
      subtitle: 'Sandstone courtyard mandap draped in ivory linen, brass lanterns, and jasmine garlands at dusk.',
      category: 'Weddings',
      categorySlug: 'weddings',
      location: 'Orai, Jalaun, Uttar Pradesh',
      guestRange: '300–600 guests',
      imageUrl: DEMO_IMAGES.royalWedding,
      displayOrder: 1,
      isFeatured: true,
    },
    {
      slug: 'minimal-floral-wedding',
      kind: 'TRENDING_EVENT',
      title: 'Minimal Floral Wedding',
      subtitle: 'Sun-dappled open-air ceremony framed by organic white blooms, cane lounges, and neutral linen.',
      category: 'Weddings',
      categorySlug: 'weddings',
      location: 'Konch, Jalaun, Uttar Pradesh',
      guestRange: '120–250 guests',
      imageUrl: DEMO_IMAGES.intimateDinner,
      displayOrder: 2,
      isFeatured: true,
    },
    {
      slug: 'luxury-birthday-setup',
      kind: 'TRENDING_EVENT',
      title: 'Luxury Birthday Setup',
      subtitle: 'Sunlit conservatory gathering with botanical floral arches, sculptural cake plinth, and curated grazing tables.',
      category: 'Birthdays',
      categorySlug: 'birthdays',
      location: 'Orai, Jalaun, Uttar Pradesh',
      guestRange: '40–100 guests',
      imageUrl: DEMO_IMAGES.birthday,
      displayOrder: 3,
      isFeatured: true,
    },
    {
      slug: 'outdoor-engagement',
      kind: 'TRENDING_EVENT',
      title: 'Outdoor Engagement',
      subtitle: 'Twilight courtyard ring ceremony with tapered beeswax candles, warm fairy lights, and seated family dinner.',
      category: 'Engagements',
      categorySlug: 'engagements',
      location: 'Ait, Jalaun, Uttar Pradesh',
      guestRange: '100–220 guests',
      imageUrl: DEMO_IMAGES.intimateDinner,
      displayOrder: 4,
      isFeatured: true,
    },
    {
      slug: 'elegant-anniversary-dinner',
      kind: 'TRENDING_EVENT',
      title: 'Elegant Anniversary Dinner',
      subtitle: 'Private garden long-table supper with heirloom brass candlesticks, acoustic strings, and five-course service.',
      category: 'Anniversaries',
      categorySlug: 'anniversaries',
      location: 'Jalaun, Uttar Pradesh',
      guestRange: '20–60 guests',
      imageUrl: DEMO_IMAGES.catering,
      displayOrder: 5,
    },
    {
      slug: 'modern-corporate-gala',
      kind: 'TRENDING_EVENT',
      title: 'Modern Corporate Gala',
      subtitle: 'Contemporary awards evening featuring architectural stage design, crisp ivory banquets, and end-to-end AV.',
      category: 'Corporate Events',
      categorySlug: 'corporate',
      location: 'Konch, Jalaun, Uttar Pradesh',
      guestRange: '150–450 guests',
      imageUrl: DEMO_IMAGES.corporate,
      displayOrder: 6,
    },
    {
      slug: 'dreamy-haldi-decoration',
      kind: 'TRENDING_EVENT',
      title: 'Dreamy Haldi Decoration',
      subtitle: 'Cascading marigold and mogra drapes, hammered brass urlis with floating petals, and courtyard folk percussion.',
      category: 'Weddings',
      categorySlug: 'weddings',
      location: 'Ait, Jalaun, Uttar Pradesh',
      guestRange: '80–180 guests',
      imageUrl: DEMO_IMAGES.haldiFloral,
      displayOrder: 7,
    },
    {
      slug: 'premium-reception-setup',
      kind: 'TRENDING_EVENT',
      title: 'Premium Reception Setup',
      subtitle: 'Candlelit heritage banquet with bespoke floral chandeliers, live regional counters, and dedicated hospitality hosts.',
      category: 'Weddings',
      categorySlug: 'weddings',
      location: 'Orai, Jalaun, Uttar Pradesh',
      guestRange: '250–500 guests',
      imageUrl: DEMO_IMAGES.royalWedding,
      displayOrder: 8,
    },

    // Inspiration Collections
    {
      slug: 'dream-wedding-ideas',
      kind: 'COLLECTION',
      title: 'Dream Wedding Ideas',
      subtitle: 'Heritage courtyards, ivory mandaps, and multi-day wedding rituals.',
      categorySlug: 'weddings',
      itemCountLabel: '18 looks',
      imageUrl: DEMO_IMAGES.royalWedding,
      displayOrder: 1,
      isFeatured: true,
    },
    {
      slug: 'understated-luxury',
      kind: 'COLLECTION',
      title: 'Understated Luxury',
      subtitle: 'Quiet palettes, candlelight, and refined hospitality without excess.',
      categorySlug: 'anniversaries',
      itemCountLabel: '12 looks',
      imageUrl: DEMO_IMAGES.intimateDinner,
      displayOrder: 2,
      isFeatured: true,
    },
    {
      slug: 'floral-decoration-inspiration',
      kind: 'COLLECTION',
      title: 'Floral Decoration Inspiration',
      subtitle: 'Marigold cascades, mogra garlands, and seasonal white garden florals.',
      categorySlug: 'weddings',
      itemCountLabel: '16 looks',
      imageUrl: DEMO_IMAGES.haldiFloral,
      displayOrder: 3,
      isFeatured: true,
    },
    {
      slug: 'birthday-themes',
      kind: 'COLLECTION',
      title: 'Birthday Themes',
      subtitle: 'Boutique milestone soirées, first birthdays, and conservatory luncheons.',
      categorySlug: 'birthdays',
      itemCountLabel: '14 looks',
      imageUrl: DEMO_IMAGES.birthday,
      displayOrder: 4,
      isFeatured: true,
    },
    {
      slug: 'intimate-celebrations',
      kind: 'COLLECTION',
      title: 'Intimate Celebrations',
      subtitle: 'Thoughtfully hosted gatherings for 25 to 90 close family and friends.',
      categorySlug: 'engagements',
      itemCountLabel: '10 looks',
      imageUrl: DEMO_IMAGES.catering,
      displayOrder: 5,
    },
    {
      slug: 'outdoor-event-ideas',
      kind: 'COLLECTION',
      title: 'Outdoor Event Ideas',
      subtitle: 'Garden lawns, open-sky courtyards, and twilight dining under Orai skies.',
      categorySlug: 'corporate',
      itemCountLabel: '15 looks',
      imageUrl: DEMO_IMAGES.corporate,
      displayOrder: 6,
    },
  ];

  for (const col of collectionDocs) {
    await EventCollection.updateOne({ slug: col.slug }, { $setOnInsert: { ...col, isActive: true } }, { upsert: true });
  }

  return { categoryMap, functionMap };
}

export async function linkDemoVendorsToMarketplace({ categoryMap, functionMap }) {
  const slugToCategoryMapping = {
    'kora-floral-atelier': {
      mainSlug: 'decoration-florists',
      subSlugs: ['mandap-stage-decoration', 'haldi-mehendi-decor'],
      functions: ['haldi', 'mehendi', 'wedding-pheras', 'reception'],
      listingType: 'DECORATION',
      isFeatured: true,
    },
    'rajwada-table-kitchens': {
      mainSlug: 'catering-food-services',
      subSlugs: ['full-wedding-catering', 'regional-bundelkhandi-catering'],
      functions: ['roka-engagement-sagai', 'tilak-shagun', 'wedding-pheras', 'reception'],
      listingType: 'CATERING',
      isFeatured: true,
    },
    'malwa-tent-hangar': {
      mainSlug: 'tent-pandal-rentals',
      subSlugs: ['german-hangar-tents', 'waterproof-pagoda-shamiyana'],
      functions: ['matkor-mandap-traditional-rituals', 'wedding-pheras', 'reception'],
      listingType: 'RENTALS',
      isFeatured: false,
    },
    'atithya-serving-staff': {
      mainSlug: 'waiter-hospitality-staff',
      subSlugs: ['uniformed-waiter-team', 'housekeeping-cleaning-crew'],
      functions: ['tilak-shagun', 'sangeet', 'wedding-pheras', 'reception'],
      listingType: 'STAFFING',
      isGroupOnly: true,
      minTeamSize: 4,
      isFeatured: false,
    },
    'nocturne-editorial-films': {
      mainSlug: 'photography-videography',
      subSlugs: ['candid-photography', 'wedding-cinematography'],
      functions: ['roka-engagement-sagai', 'haldi', 'mehendi', 'sangeet', 'wedding-pheras', 'reception'],
      listingType: 'PHOTOGRAPHY',
      isFeatured: true,
    },
    'meridian-stage-sound': {
      mainSlug: 'lighting-production',
      subSlugs: ['stage-truss-lighting', 'sound-systems-pa-rigging', 'led-walls-visual-screens'],
      functions: ['sangeet', 'jaimala-varmala', 'reception'],
      listingType: 'LIGHTING',
      isFeatured: true,
    },
  };

  for (const [vendorSlug, cfg] of Object.entries(slugToCategoryMapping)) {
    const vendor = await Vendor.findOne({ slug: vendorSlug });
    if (!vendor) continue;

    const mainCat = categoryMap.get(cfg.mainSlug);
    const subCats = cfg.subSlugs.map((s) => categoryMap.get(s)).filter(Boolean);

    if (mainCat && !vendor.primaryCategoryId) {
      vendor.primaryCategoryId = mainCat._id;
    }
    if (subCats.length && (!vendor.subcategoryIds || vendor.subcategoryIds.length === 0)) {
      vendor.subcategoryIds = subCats.map((c) => c._id);
    }
    vendor.status = vendor.approvalStatus === 'APPROVED' ? 'approved' : 'pending';
    vendor.district = vendor.district || 'Jalaun';
    vendor.state = vendor.state || 'Uttar Pradesh';
    if (!vendor.serviceDistricts || vendor.serviceDistricts.length === 0) {
      vendor.serviceDistricts = ['Jalaun'];
    }
    if (cfg.isGroupOnly) {
      vendor.isGroupOnly = true;
      vendor.minTeamSize = cfg.minTeamSize || 4;
    }
    if (cfg.isFeatured) {
      vendor.isFeatured = true;
    }
    await vendor.save();

    // Ensure at least one VendorListing exists for each seeded demo vendor
    const listingSlug = `${vendor.slug}-primary`;
    const primaryImg = vendor.portfolio?.[0]?.url || DEMO_IMAGES.royalWedding;
    const listing = await VendorListing.findOneAndUpdate(
      { slug: listingSlug },
      {
        $setOnInsert: {
          vendorId: vendor._id,
          userId: vendor.userId,
          title: vendor.businessName,
          slug: listingSlug,
          listingType: cfg.listingType,
          categoryId: mainCat?._id || null,
          subcategoryIds: subCats.map((c) => c._id),
          description: vendor.description,
          city: vendor.city,
          district: vendor.district,
          state: vendor.state,
          serviceCities: vendor.serviceAreas || ['Orai'],
          specifications: {
            teamSize: vendor.teamSize || 1,
          },
          pricing: {
            startingPrice: vendor.pricing?.startingPrice || 0,
            unit: vendor.pricing?.unit || 'per event',
            displayLabel: vendor.pricing?.displayLabel || 'Custom Quote',
          },
          coverImage: primaryImg,
          images: (vendor.portfolio || []).map((p, idx) => ({
            url: p.url,
            title: p.title || vendor.businessName,
            section: 'portfolio',
            isPrimary: idx === 0,
          })),
          approvalStatus: vendor.approvalStatus === 'APPROVED' ? 'approved' : 'pending',
          isActive: true,
          isFeatured: Boolean(cfg.isFeatured),
        },
      },
      { upsert: true, new: true }
    );

    // Map vendor + listing to wedding functions idempotently
    for (const fnSlug of cfg.functions) {
      const fnDoc = functionMap.get(fnSlug);
      if (!fnDoc) continue;
      await VendorFunctionMapping.updateOne(
        { vendorId: vendor._id, listingId: listing._id, functionId: fnDoc._id },
        { $setOnInsert: { isActive: true } },
        { upsert: true }
      );
    }
  }
}
