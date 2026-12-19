import dotenv from 'dotenv';
import { connectDB, disconnectDB } from '../config/db.js';
import User from '../models/User.js';
import VendorCategory from '../models/VendorCategory.js';
import {
  linkDemoVendorsToMarketplace,
  seedMarketplaceTaxonomyAndContent,
} from './marketplaceSeedData.js';
import Vendor from '../models/Vendor.js';
import VendorService from '../models/VendorService.js';
import Venue from '../models/Venue.js';
import Menu from '../models/Menu.js';
import Package from '../models/Package.js';
import MediaAsset from '../models/MediaAsset.js';
import SiteContent from '../models/SiteContent.js';

dotenv.config();

const DEMO_IMAGES = {
  royalWedding: '/src/assets/images/hero_royal_wedding_1797332416057.jpg',
  haldiFloral: '/src/assets/images/event_haldi_floral_1797332414347.jpg',
  catering: '/src/assets/images/service_catering_table_1797332419247.jpg',
  intimateDinner: '/src/assets/images/event_intimate_dinner_1797332415782.jpg',
  birthday: '/src/assets/images/event_birthday_soiree_1797332420149.jpg',
  corporate: '/src/assets/images/event_corporate_gala_1797332418153.jpg',
};

const DEMO_VENDOR_PASSWORD = 'DemoVendorPassword123';

export async function runSeed() {
  // 1. Seed 14 Vendor Categories, Subcategories, 12 Wedding Functions, Locations & Dynamic CMS
  const { categoryMap, functionMap } = await seedMarketplaceTaxonomyAndContent();

  // 2. Optional Admin from environment variables
  const adminEmail = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD?.trim();
  const adminPhone = process.env.SEED_ADMIN_PHONE?.trim();

  if (adminEmail && adminPassword && adminPhone) {
    const existingAdmin = await User.findOne({ email: adminEmail });

    if (!existingAdmin) {
      await User.create({
        name: 'Platform Administrator',
        email: adminEmail,
        phone: adminPhone,
        password: adminPassword,
        role: 'ADMIN',
        city: 'Orai',
        isEmailVerified: true,
        emailVerifiedAt: new Date(),
      });
      console.log(`[Seed] Created Admin account for ${adminEmail}`);
    }
  }

  // 3. Seed Demo Venues
  const demoVenues = [
    {
      name: 'Orai Courtyard & Lawns (Demo)',
      slug: 'malwa-courtyard-lawns',
      venueType: 'Garden',
      city: 'Orai',
      location: 'Kalpi Road, Orai',
      address: 'Kalpi Road, Near Ram Leela Ground, Orai, Jalaun',
      capacityMin: 120,
      capacityMax: 650,
      indoorOutdoor: 'BOTH',
      parkingCapacity: 180,
      roomsCount: 24,
      hasPowerBackup: true,
      isAccessible: true,
      facilities: ['Sandstone Courtyard', 'Manicured Lawn', 'Bridal Suite', 'Valet Parking', 'DG Backup'],
      indicativePrice: 240000,
      description: 'Demo Showcase: Open-sky sandstone courtyard with adjoining lawn and 24 guest suites in Orai.',
      images: [DEMO_IMAGES.royalWedding, DEMO_IMAGES.intimateDinner],
      isDemo: true,
    },
    {
      name: 'The Pavilion House Glasshouse (Demo)',
      slug: 'pavilion-house-indore',
      venueType: 'Banquet',
      city: 'Jalaun',
      location: 'Jhansi Road, Jalaun',
      address: 'Jhansi Road, Near Tehsil Office, Jalaun',
      capacityMin: 40,
      capacityMax: 280,
      indoorOutdoor: 'INDOOR',
      parkingCapacity: 90,
      roomsCount: 8,
      hasPowerBackup: true,
      isAccessible: true,
      facilities: ['Air-Conditioned Hall', 'Daylight Glasshouse', 'Wheelchair Ramp', 'In-House AV'],
      indicativePrice: 110000,
      description: 'Demo Showcase: Sunlit conservatory and acoustically treated banquet hall in Jalaun.',
      images: [DEMO_IMAGES.birthday, DEMO_IMAGES.corporate],
      isDemo: true,
    },
    {
      name: 'Betwa Heritage Resort & Lawns (Demo)',
      slug: 'narmada-heritage-resort',
      venueType: 'Resort',
      city: 'Konch',
      location: 'Konch-Kalpi Road, Konch',
      address: 'Konch-Kalpi Road, Near Betwa Bridge, Konch, Jalaun',
      capacityMin: 200,
      capacityMax: 1200,
      indoorOutdoor: 'BOTH',
      parkingCapacity: 320,
      roomsCount: 52,
      hasPowerBackup: true,
      isAccessible: true,
      facilities: ['Poolside Lawn', 'Banquet Hall', '52 Rooms', 'Helipad / Baraat Entry', 'Generator Backup'],
      indicativePrice: 360000,
      description: 'Demo Showcase: Multi-function wedding resort suited for residential celebrations in Konch.',
      images: [DEMO_IMAGES.royalWedding, DEMO_IMAGES.haldiFloral],
      isDemo: true,
    },
    {
      name: 'Vindhya Retreat Farmhouse (Demo)',
      slug: 'vindhya-retreat-farmhouse',
      venueType: 'Farmhouse',
      city: 'Ait',
      location: 'Ait Road, Ait',
      address: 'Ait Road, Near Jamuna Dham, Ait, Jalaun',
      capacityMin: 50,
      capacityMax: 220,
      indoorOutdoor: 'OUTDOOR',
      parkingCapacity: 60,
      roomsCount: 6,
      hasPowerBackup: true,
      isAccessible: false,
      facilities: ['Garden Lawn', 'Courtyard Veranda', '6 Family Rooms'],
      indicativePrice: 85000,
      description: 'Demo Showcase: Intimate hillside farmhouse ideal for Haldi, Mehendi, and sundowners in Ait.',
      images: [DEMO_IMAGES.haldiFloral, DEMO_IMAGES.intimateDinner],
      isDemo: true,
    },
  ];

  for (const v of demoVenues) {
    await Venue.updateOne({ slug: v.slug }, { $set: v }, { upsert: true });
  }

  // 4. Seed Demo Menus
  const demoMenus = [
    {
      name: 'Bundeli Royal Vegetarian Feast (Demo)',
      slug: 'malwa-royal-vegetarian-feast',
      cuisineType: 'Regional Bundeli & North Indian',
      dietaryTags: ['VEGETARIAN', 'JAIN'],
      allergyHandling: true,
      dishCount: 18,
      liveCounters: ['Orai Chaat Counter', 'Hot Jalebi & Rabri Station', 'Wood-Fired Kulcha'],
      servingFormat: 'Buffet with heirloom brass chafing & plated family VIP table',
      indicativePerPlatePrice: 1250,
      dishes: {
        starters: ['Dal Bafla Bites', 'Paneer Tikka Angara', 'Hara Bhara Kebab', 'Corn Cheese Balls'],
        mains: ['Bundeli Paneer Lababdar', 'Dal Tadka', 'Jodhpuri Gatte', 'Seasonal Sabzi', 'Veg Dum Biryani'],
        breadsAndRice: ['Tandoori Roti', 'Missi Roti', 'Garlic Naan', 'Jeera Pulao'],
        desserts: ['Mawa Bati', 'Moong Dal Halwa', 'Kesar Rasmalai'],
        beverages: ['Kesar Badam Thandai', 'Fresh Lime Mint Cooler'],
      },
      description: 'Demo Menu: Pure vegetarian Bundeli and royal banquet menu with dedicated Jain prep counter.',
      images: [DEMO_IMAGES.catering],
      isDemo: true,
    },
    {
      name: 'Contemporary Vegan & Satvik Table (Demo)',
      slug: 'contemporary-vegan-satvik',
      cuisineType: 'Modern Indian & Continental',
      dietaryTags: ['VEGETARIAN', 'JAIN', 'VEGAN'],
      allergyHandling: true,
      dishCount: 14,
      liveCounters: ['Artisanal Grazing Board', 'Live Pasta & Risotto Counter'],
      servingFormat: 'Plated sit-down or boutique buffet',
      indicativePerPlatePrice: 1450,
      dishes: {
        starters: ['Avocado Chaat Tartlets', 'Truffle Mushroom Crostini', 'Crispy Lotus Stem'],
        mains: ['Thai Green Curry', 'Subz Diwani Handi', 'Herb Grilled Vegetables'],
        breadsAndRice: ['Focaccia', 'Jasmine Rice', 'Butter Naan'],
        desserts: ['Coconut Panna Cotta', 'Dark Chocolate Tart'],
        beverages: ['Hibiscus Iced Tea', 'Cold-Pressed Citrus Spritz'],
      },
      description: 'Demo Menu: Nut-allergy aware menu with separate vegan and no-onion-garlic Jain prep.',
      images: [DEMO_IMAGES.intimateDinner],
      isDemo: true,
    },
  ];

  for (const m of demoMenus) {
    await Menu.updateOne({ slug: m.slug }, { $setOnInsert: m }, { upsert: true });
  }

  // 5. Seed Demo Packages
  const demoPackages = [
    {
      name: 'Essential Celebration Package (Demo)',
      slug: 'essential-wedding-package',
      tier: 'Essential',
      eventType: 'Wedding',
      designedFor: 'Smaller, value-focused weddings',
      illustrativePriceBand: '₹3–7 lakh (Indicative)',
      indicativeBasePrice: 450000,
      includedGuestCount: 150,
      additionalGuestPerPersonRate: 1100,
      numberOfFunctions: 1,
      eventDuration: '1 Day (8 hours)',
      venueInclusion: 'Community Hall or Garden Lawn (to be confirmed)',
      tentArea: '2,500 sq. ft. waterproof canopy',
      stageDimensions: '16 x 12 ft compact floral stage',
      furnitureQuantities: '150 banquet chairs, 15 round tables, 2 couple sofas',
      decorationSpec: 'Artificial & seasonal floral backdrop with entry gate',
      menuDishCount: '12 dishes (3 starters, 4 mains, breads, rice, 2 desserts)',
      foodServingFormat: 'Standard Buffet',
      cateringTeam: '1 Head Chef + 4 Cooks',
      serviceStaffCount: '8 Waiters + 2 Cleaners',
      vehiclesSpec: 'Not included (available as add-on)',
      travelDistanceDuration: 'Local city limits',
      photographyVideoInclusion: 'Candid photography (1 photographer, 8 hrs)',
      accommodationInclusion: 'Not included',
      transportationInclusion: 'Not included',
      powerBackup: '62.5 kVA generator backup (8 hours)',
      toiletsAndWater: 'Venue washrooms + 20L dispenser stations',
      cleaningAndSecurity: '2 Security guards + post-event cleanup crew',
      inclusions: ['Single-day venue coordination', '150-guest catering', 'Basic stage & canopy', '8 serving staff'],
      exclusions: ['Guest accommodation', 'Outstation fleet', 'Drone videography', 'Applicable GST'],
      images: [DEMO_IMAGES.haldiFloral],
      isDemo: true,
    },
    {
      name: 'Classic Family Wedding Package (Demo)',
      slug: 'classic-wedding-package',
      tier: 'Classic',
      eventType: 'Wedding',
      designedFor: 'Mid-size family weddings',
      illustrativePriceBand: '₹7–15 lakh (Indicative)',
      indicativeBasePrice: 1050000,
      includedGuestCount: 250,
      additionalGuestPerPersonRate: 1350,
      numberOfFunctions: 2,
      eventDuration: '2 Days (Haldi/Sangeet + Wedding)',
      venueInclusion: 'Garden Lawn + AC Banquet Hall',
      tentArea: '5,000 sq. ft. waterproof pagoda & dining pavilion',
      stageDimensions: '24 x 16 ft Sangeet stage + traditional Mandap',
      furnitureQuantities: '250 chairs, 25 dining tables, 6 lounge sofa sets',
      decorationSpec: 'Fresh marigold & rose floral mandap + illuminated walkway',
      menuDishCount: '16 dishes + 2 live counters',
      foodServingFormat: 'Heirloom buffet with VIP family table service',
      cateringTeam: '2 Chefs + 8 Cooks',
      serviceStaffCount: '14 Waiters + 4 Housekeeping + 4 Security',
      vehiclesSpec: '2 Chauffeured Sedans + 1 Bridal Car',
      travelDistanceDuration: 'Up to 80 km / 8 hrs per vehicle',
      photographyVideoInclusion: 'Candid + Traditional Photo & Highlight Film',
      accommodationInclusion: '6 family rooms for 1 night (subject to venue)',
      transportationInclusion: 'Local airport/station transfers included',
      powerBackup: '125 kVA silent DG set included',
      toiletsAndWater: 'Venue restrooms + 1 attendant',
      cleaningAndSecurity: 'Dedicated day & night housekeeping + 4 security personnel',
      inclusions: ['2-day multi-function coordination', 'Mandap & Sangeet decor', '250-guest catering', 'Photo + Video team'],
      exclusions: ['Liquor permits', 'Celebrity artist fees', 'Applicable GST'],
      images: [DEMO_IMAGES.royalWedding],
      isDemo: true,
    },
    {
      name: 'Premium Multi-Function Wedding (Demo)',
      slug: 'premium-wedding-package',
      tier: 'Premium',
      eventType: 'Wedding',
      designedFor: 'Larger or multi-function weddings',
      illustrativePriceBand: '₹15–30 lakh (Indicative)',
      indicativeBasePrice: 2150000,
      includedGuestCount: 400,
      additionalGuestPerPersonRate: 1650,
      numberOfFunctions: 4,
      eventDuration: '2.5 Days (Haldi, Mehendi, Sangeet, Wedding & Reception)',
      venueInclusion: 'Resort or Heritage Courtyard & Lawns',
      tentArea: '10,000 sq. ft. German Hangar / draped courtyard',
      stageDimensions: '36 x 20 ft production stage + custom floral mandap',
      furnitureQuantities: '400 chairs, 40 tables, 12 cane/velvet lounge clusters',
      decorationSpec: 'Custom theme florals, chandeliers, entry tunnel & photo booth',
      menuDishCount: '22 dishes + 5 live gourmet counters',
      foodServingFormat: 'Luxury buffet + dedicated plated hospitality',
      cateringTeam: '3 Executive Chefs + 14 Cooks',
      serviceStaffCount: '24 Waiters + 6 Housekeeping + 8 Security',
      vehiclesSpec: '4 Sedans, 2 SUVs, 1 Luxury Bridal Car, 2 Tempo Travellers',
      travelDistanceDuration: 'Up to 150 km / day',
      photographyVideoInclusion: 'Multi-camera cinematic film + editorial team + drone (where permitted)',
      accommodationInclusion: '20 rooms for 2 nights (subject to property inventory)',
      transportationInclusion: 'Full guest shuttle & VIP transfers',
      powerBackup: 'Dual redundant silent DG backup',
      toiletsAndWater: 'AC luxury mobile washroom + venue facilities',
      cleaningAndSecurity: '24/7 venue security & continuous housekeeping crew',
      inclusions: ['Dedicated 3-person planning team', '4 wedding functions', 'LED wall & concert audio', '20 rooms accommodation'],
      exclusions: ['Outstation airfare', 'Custom fireworks permissions', 'Applicable GST'],
      images: [DEMO_IMAGES.intimateDinner],
      isDemo: true,
    },
    {
      name: 'Luxury Royal Destination Package (Demo)',
      slug: 'luxury-wedding-package',
      tier: 'Luxury',
      eventType: 'Wedding',
      designedFor: 'High-production weddings',
      illustrativePriceBand: '₹30 lakh+ (Indicative)',
      indicativeBasePrice: 3400000,
      includedGuestCount: 600,
      additionalGuestPerPersonRate: 2100,
      numberOfFunctions: 5,
      eventDuration: '3 Days (Full Residential Production)',
      venueInclusion: 'Exclusive Buyout Heritage Resort / Palace Property',
      tentArea: '16,000+ sq. ft. German Hangar with climate cooling',
      stageDimensions: '48 x 24 ft architectural concert stage + bespoke mandap',
      furnitureQuantities: '600 custom chairs, 60 banquet tables, 20 designer lounge zones',
      decorationSpec: 'Imported & heirloom floral architecture, bespoke lighting & art installations',
      menuDishCount: '30+ curated dishes + 8 specialty live stations',
      foodServingFormat: 'Royal plated & gourmet stations with sommelier-style mocktail bar',
      cateringTeam: '5 Master Chefs + 22 Cooks',
      serviceStaffCount: '40 uniformed waiters + 10 stewards + 12 security',
      vehiclesSpec: 'Luxury fleet + 4 guest coaches + airport hospitality desk',
      travelDistanceDuration: 'Unlimited local + scheduled outstation pickups',
      photographyVideoInclusion: 'Editorial studio + 4K cinema crew + same-day edit',
      accommodationInclusion: '50+ rooms full buyout (subject to resort availability)',
      transportationInclusion: 'Dedicated fleet manager & 24/7 shuttle desk',
      powerBackup: 'Twin 250 kVA synchronized DG sets',
      toiletsAndWater: 'Luxury hospitality trailers + mineral hydration stations',
      cleaningAndSecurity: 'Round-the-clock uniformed security & concierge',
      inclusions: ['End-to-end luxury production', 'Full property buyout coordination', '5 functions', 'Dedicated 6-member planning desk'],
      exclusions: ['Celebrity performance contracts', 'Statutory taxes'],
      images: [DEMO_IMAGES.royalWedding],
      isDemo: true,
    },
    {
      name: 'Micro / Village Intimate Wedding (Demo)',
      slug: 'micro-village-wedding-package',
      tier: 'Micro / Village Wedding',
      eventType: 'Wedding',
      designedFor: 'Small guest count or local courtyard / village setup',
      illustrativePriceBand: 'Custom quote (from ~₹1.8 lakh indicative)',
      indicativeBasePrice: 185000,
      includedGuestCount: 80,
      additionalGuestPerPersonRate: 750,
      numberOfFunctions: 1,
      eventDuration: '1 Day',
      venueInclusion: 'Home courtyard, local ground, or community hall',
      tentArea: '1,500 sq. ft. traditional shamiyana / waterproof canopy',
      stageDimensions: '12 x 10 ft traditional mandap & seating',
      furnitureQuantities: '80 cushioned chairs, 8 buffet tables, 1 mandap set',
      decorationSpec: 'Fresh marigold garlands, fabric drapes & earthen lamps',
      menuDishCount: '10 regional traditional dishes',
      foodServingFormat: 'Traditional seated pangat or clean buffet',
      cateringTeam: '1 Halwai / Chef + 3 Assistants',
      serviceStaffCount: '6 Serving staff + 2 Cleaners',
      vehiclesSpec: 'Not included',
      travelDistanceDuration: 'Local',
      photographyVideoInclusion: 'To be confirmed (optional add-on)',
      accommodationInclusion: 'Not included',
      transportationInclusion: 'Not included',
      powerBackup: '30 kVA portable generator',
      toiletsAndWater: 'Portable clean water station & local facilities',
      cleaningAndSecurity: '2 local support staff',
      inclusions: ['Traditional shamiyana tent', 'Regional halwai catering', 'Fresh marigold decor', '6 servers'],
      exclusions: ['Venue rent if private', 'Photography', 'Bridal makeup'],
      images: [DEMO_IMAGES.haldiFloral],
      isDemo: true,
    },
  ];

  for (const pkg of demoPackages) {
    await Package.updateOne({ slug: pkg.slug }, { $setOnInsert: pkg }, { upsert: true });
  }

  // 6. Seed Demo Vendors
  const demoVendorAccounts = [
    {
      email: 'demo.kora@utsava.demo',
      phone: '+919000000101',
      ownerName: 'Aarav Joshi (Demo)',
      businessName: 'Kora Floral & Mandap Atelier (Demo)',
      slug: 'kora-floral-atelier',
      vendorType: 'Stage and Mandap Decoration',
      additionalCategories: ['Decoration'],
      city: 'Orai',
      serviceAreas: ['Orai', 'Jalaun', 'Konch', 'Ait'],
      experienceYears: 8,
      teamSize: 18,
      startingPrice: 85000,
      unit: 'per function',
      description: 'Demo Partner: Editorial floral design studio crafting marigold Haldi courtyards and ivory linen mandaps.',
      portfolio: [{ type: 'IMAGE', url: DEMO_IMAGES.haldiFloral, title: 'Haldi Marigold Courtyard (Demo)' }],
      categorySpecificDetails: { decorationThemes: ['Minimal Ivory', 'Heritage Marigold'], stageSizes: ['16x12', '24x16', '36x20'] },
      serviceTitle: 'Bespoke Mandap & Stage Decor (Demo)',
      serviceModel: 'FIXED',
      servicePrice: 85000,
    },
    {
      email: 'demo.rajwada@utsava.demo',
      phone: '+919000000102',
      ownerName: 'Meera Kulkarni (Demo)',
      businessName: 'The Rajwada Table Kitchens (Demo)',
      slug: 'rajwada-table-kitchens',
      vendorType: 'Catering / Food Provider',
      additionalCategories: ['Waiter / Serving Staff'],
      city: 'Jalaun',
      serviceAreas: ['Orai', 'Jalaun', 'Konch', 'Ait'],
      experienceYears: 12,
      teamSize: 45,
      startingPrice: 1250,
      unit: 'per plate',
      description: 'Demo Partner: Hospitality-led catering collective pairing regional Bundeli menus with trained banquet servers.',
      portfolio: [{ type: 'IMAGE', url: DEMO_IMAGES.catering, title: 'Buffet Styling (Demo)' }],
      categorySpecificDetails: { cuisines: ['Bundeli Vegetarian', 'Jain', 'North Indian'], servingCapacity: 1500 },
      serviceTitle: 'Royal Bundeli Vegetarian Banquet (Demo)',
      serviceModel: 'PER_PERSON',
      servicePrice: 1250,
    },
    {
      email: 'demo.shamiyana@utsava.demo',
      phone: '+919000000103',
      ownerName: 'Vikram Patidar (Demo)',
      businessName: 'Jalaun Tent & German Hangar Co. (Demo)',
      slug: 'malwa-tent-hangar',
      vendorType: 'Tent Provider',
      additionalCategories: ['Furniture and Rental Equipment', 'Lighting and Sound'],
      city: 'Konch',
      serviceAreas: ['Orai', 'Jalaun', 'Konch', 'Ait'],
      experienceYears: 15,
      teamSize: 32,
      startingPrice: 48000,
      unit: 'per setup',
      description: 'Demo Partner: Waterproof German hangars, pagodas, wooden flooring, banquet seating, and standby generators.',
      portfolio: [{ type: 'IMAGE', url: DEMO_IMAGES.royalWedding, title: 'Courtyard Canopy (Demo)' }],
      categorySpecificDetails: { tentTypes: ['German Hangar', 'Waterproof Pagoda', 'Rajasthani Shamiyana'], tentDimensions: 'Up to 20,000 sq.ft.' },
      serviceTitle: 'Waterproof Pagoda & Seating Setup (Demo)',
      serviceModel: 'FIXED',
      servicePrice: 48000,
    },
    {
      email: 'demo.seva@utsava.demo',
      phone: '+919000000104',
      ownerName: 'Rohan Verma (Demo)',
      businessName: 'Atithya Uniformed Waiters & Hospitality (Demo)',
      slug: 'atithya-serving-staff',
      vendorType: 'Waiter / Serving Staff',
      additionalCategories: ['Housekeeping / Cleaning', 'Event Support Staff'],
      city: 'Orai',
      serviceAreas: ['Orai', 'Jalaun', 'Konch', 'Ait'],
      experienceYears: 6,
      teamSize: 60,
      startingPrice: 1400,
      unit: 'per waiter / shift',
      description: 'Demo Partner: Trained uniformed waiters, buffet captains, VIP table stewards, and post-event housekeeping teams.',
      portfolio: [{ type: 'IMAGE', url: DEMO_IMAGES.intimateDinner, title: 'Table Service (Demo)' }],
      categorySpecificDetails: { waiterCount: 60 },
      serviceTitle: 'Uniformed Banquet Server Shift (Demo)',
      serviceModel: 'PER_UNIT',
      servicePrice: 1400,
    },
    {
      email: 'demo.nocturne@utsava.demo',
      phone: '+919000000105',
      ownerName: 'Kabir Sen (Demo)',
      businessName: 'Nocturne Editorial & Films (Demo)',
      slug: 'nocturne-editorial-films',
      vendorType: 'Photographer',
      additionalCategories: ['Videographer'],
      city: 'Jalaun',
      serviceAreas: ['Orai', 'Jalaun', 'Konch', 'Ait'],
      experienceYears: 7,
      teamSize: 9,
      startingPrice: 75000,
      unit: 'per day',
      description: 'Demo Partner: Candid documentary photography and unhurried wedding films.',
      portfolio: [{ type: 'IMAGE', url: DEMO_IMAGES.intimateDinner, title: 'Candlelit Portraits (Demo)' }],
      serviceTitle: 'Full-Day Candid Photography & Film (Demo)',
      serviceModel: 'PER_DAY',
      servicePrice: 75000,
    },
    {
      email: 'demo.meridian@utsava.demo',
      phone: '+919000000106',
      ownerName: 'Devika Sharma (Demo)',
      businessName: 'Meridian Stage, DJ & Sound (Demo)',
      slug: 'meridian-stage-sound',
      vendorType: 'Lighting and Sound',
      additionalCategories: ['DJ / Entertainment'],
      city: 'Ait',
      serviceAreas: ['Orai', 'Jalaun', 'Konch', 'Ait'],
      experienceYears: 9,
      teamSize: 14,
      startingPrice: 55000,
      unit: 'per event',
      description: 'Demo Partner: Architectural lighting, line-array audio, LED walls, and Sangeet DJs.',
      portfolio: [{ type: 'IMAGE', url: DEMO_IMAGES.corporate, title: 'Stage Lighting (Demo)' }],
      serviceTitle: 'Sangeet Audio, Truss & Moving Lights (Demo)',
      serviceModel: 'FIXED',
      servicePrice: 55000,
    },
  ];

  for (const item of demoVendorAccounts) {
    let user = await User.findOne({ email: item.email });

    if (!user) {
      user = await User.create({
        name: item.ownerName,
        email: item.email,
        phone: item.phone,
        password: DEMO_VENDOR_PASSWORD,
        role: 'VENDOR',
        city: item.city,
        isEmailVerified: true,
        emailVerifiedAt: new Date(),
      });
    } else {
      user.name = item.ownerName;
      user.phone = item.phone;
      user.password = DEMO_VENDOR_PASSWORD;
      user.city = item.city;
      user.isEmailVerified = true;
      user.emailVerifiedAt = user.emailVerifiedAt || new Date();
      await user.save();
    }

    let vendor = await Vendor.findOne({ slug: item.slug });

    if (!vendor) {
      vendor = await Vendor.create({
        userId: user._id,
        ownerName: item.ownerName,
        businessName: item.businessName,
        slug: item.slug,
        vendorType: item.vendorType,
        additionalCategories: item.additionalCategories || [],
        description: item.description,
        city: item.city,
        serviceAreas: item.serviceAreas,
        experienceYears: item.experienceYears,
        teamSize: item.teamSize,
        categorySpecificDetails: item.categorySpecificDetails || {},
        pricing: {
          startingPrice: item.startingPrice,
          pricingModel: item.serviceModel,
          unit: item.unit,
          displayLabel: `Indicative from ₹${item.startingPrice.toLocaleString('en-IN')} (${item.unit})`,
          isPriceVerified: false,
        },
        portfolio: item.portfolio,
        approvalStatus: 'APPROVED',
        operationalStatus: 'ACTIVE',
        isVerified: true,
        isDemo: true,
        approvedAt: new Date(),
      });

      await VendorService.create({
        vendorId: vendor._id,
        userId: user._id,
        title: item.serviceTitle,
        category: item.vendorType,
        description: item.description,
        pricingModel: item.serviceModel,
        unitPrice: item.servicePrice,
        unitLabel: item.unit,
        images: item.portfolio.map((p) => p.url),
      });
    } else {
      vendor.userId = user._id;
      vendor.ownerName = item.ownerName;
      vendor.businessName = item.businessName;
      vendor.vendorType = item.vendorType;
      vendor.additionalCategories = item.additionalCategories || [];
      vendor.description = item.description;
      vendor.city = item.city;
      vendor.serviceAreas = item.serviceAreas;
      vendor.experienceYears = item.experienceYears;
      vendor.teamSize = item.teamSize;
      vendor.categorySpecificDetails = item.categorySpecificDetails || {};
      vendor.pricing = {
        startingPrice: item.startingPrice,
        pricingModel: item.serviceModel,
        unit: item.unit,
        displayLabel: `Indicative from ₹${item.startingPrice.toLocaleString('en-IN')} (${item.unit})`,
        isPriceVerified: false,
      };
      vendor.portfolio = item.portfolio;
      vendor.approvalStatus = 'APPROVED';
      vendor.operationalStatus = 'ACTIVE';
      vendor.isVerified = true;
      vendor.isDemo = true;
      vendor.approvedAt = vendor.approvedAt || new Date();
      await vendor.save();
    }
  }

  // 7. Seed Demo Media Gallery & Site Content
  const mediaItems = [
    { category: 'Weddings', title: 'Royal Courtyard Mandap (Demo)', url: DEMO_IMAGES.royalWedding, isDemo: true },
    { category: 'Decoration', title: 'Marigold Haldi Drapes (Demo)', url: DEMO_IMAGES.haldiFloral, isDemo: true },
    { category: 'Food & Menus', title: 'Heirloom Brass Catering Table (Demo)', url: DEMO_IMAGES.catering, isDemo: true },
    { category: 'Intimate Events', title: 'Candlelit Garden Supper (Demo)', url: DEMO_IMAGES.intimateDinner, isDemo: true },
    { category: 'Birthdays', title: 'Sunlit Conservatory Soiree (Demo)', url: DEMO_IMAGES.birthday, isDemo: true },
    { category: 'Lighting & Stage', title: 'Modern Gala Stage Production (Demo)', url: DEMO_IMAGES.corporate, isDemo: true },
  ];

  for (const asset of mediaItems) {
    await MediaAsset.updateOne(
      { title: asset.title },
      { $setOnInsert: { ...asset, assetType: 'IMAGE', isPublic: true, isVerified: false } },
      { upsert: true }
    );
  }

  await SiteContent.updateOne(
    { key: 'main' },
    {
      $setOnInsert: {
        key: 'main',
        heroHeadline: 'Make Every Celebration Unforgettable.',
        heroSubheading:
          'Plan weddings, family celebrations, and special events with the right venues, vendors, services, and expert coordination — all in one place.',
        featuredCities: ['Orai', 'Konch', 'Jalaun', 'Ait'],
        testimonials: [],
      },
    },
    { upsert: true }
  );

  // 8. Link Demo Vendors into VendorListings & WeddingFunctionMappings
  await linkDemoVendorsToMarketplace({ categoryMap, functionMap });

  console.log('[Seed] Database seeding complete.');
}

if (process.argv[1] && process.argv[1].endsWith('seedDatabase.js')) {
  connectDB()
    .then(async () => {
      await runSeed();
      await disconnectDB();
      process.exit(0);
    })
    .catch((err) => {
      console.error('[Seed] Failed:', err);
      process.exit(1);
    });
}