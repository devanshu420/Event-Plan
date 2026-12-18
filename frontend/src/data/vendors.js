import { MEDIA } from './media';

/**
 * Demo showcase listings representing venues and service partners
 * across Orai, Konch, Jalaun and Ait, Uttar Pradesh.
 * Explicitly marked as Demo Showcase — never makes false verification or availability claims.
 */
export const DEMO_VENDORS = [
  {
    id: 'malwa-courtyard-lawns',
    slug: 'malwa-courtyard-lawns',
    businessName: 'Malwa Courtyard & Lawns',
    category: 'Venues',
    serviceSlug: 'venues',
    location: 'Orai, Jalaun, Uttar Pradesh',
    isDemo: true,
    startingPrice: 'On enquiry · Demo estimate from ₹2,40,000',
    capacity: 'Up to 600 guests',
    description:
      'An open-sky sandstone courtyard paired with an adjoining manicured lawn and indoor heritage hall, suited for multi-day weddings and twilight receptions.',
    servicesOffered: [
      'Main sandstone courtyard',
      'Adjoining garden lawn',
      '24 guest suites for family stay',
      'Dedicated dining pavilion',
    ],
    images: [MEDIA.heroWedding, MEDIA.intimateDinner, MEDIA.haldiFloral],
  },
  {
    id: 'kora-floral-atelier',
    slug: 'kora-floral-atelier',
    businessName: 'Kora Floral & Space Atelier',
    category: 'Decoration',
    serviceSlug: 'decoration',
    location: 'Konch, Jalaun, Uttar Pradesh',
    isDemo: true,
    startingPrice: 'On enquiry · Demo estimate from ₹85,000',
    capacity: 'Intimate to 500+ guest setups',
    description:
      'Editorial floral design studio crafting restrained marigold Haldi courtyards, ivory linen mandaps, and candlelit garden tablescapes.',
    servicesOffered: [
      'Bespoke mandap & stage architecture',
      'Fresh mogra & marigold installations',
      'Candlelit table styling',
      'Custom spatial moodboarding',
    ],
    images: [MEDIA.haldiFloral, MEDIA.heroWedding, MEDIA.birthdaySoiree],
  },
  {
    id: 'rajwada-table-kitchens',
    slug: 'rajwada-table-kitchens',
    businessName: 'The Rajwada Table Kitchens',
    category: 'Catering',
    serviceSlug: 'catering',
    location: 'Jalaun, Uttar Pradesh',
    isDemo: true,
    startingPrice: 'On enquiry · Demo estimate from ₹1,250 / plate',
    capacity: '40 to 1,200 guests',
    description:
      'Hospitality-led catering collective pairing regional Bundelkhandi & royal Indian courses with artisanal brass presentation and attentive table service.',
    servicesOffered: [
      'Regional Bundelkhandi & royal Indian menus',
      'Contemporary grazing & live chaat counters',
      'Heirloom brass & stoneware styling',
      'Trained hospitality & buffet captains',
    ],
    images: [MEDIA.cateringTable, MEDIA.intimateDinner, MEDIA.corporateGala],
  },
  {
    id: 'nocturne-editorial-films',
    slug: 'nocturne-editorial-films',
    businessName: 'Nocturne Editorial & Films',
    category: 'Photography',
    serviceSlug: 'photography',
    location: 'Ait, Jalaun, Uttar Pradesh',
    isDemo: true,
    startingPrice: 'On enquiry · Demo estimate from ₹75,000 / day',
    capacity: 'Weddings, engagements & portraits',
    description:
      'Documentary-style photography and film collective capturing warm, natural-light portraits and unscripted family celebrations without intrusive staging.',
    servicesOffered: [
      'Candid editorial photography',
      'Documentary celebration films',
      'Fine-art printed heirloom albums',
      'Pre-wedding & family portrait sessions',
    ],
    images: [MEDIA.intimateDinner, MEDIA.heroWedding, MEDIA.birthdaySoiree],
  },
  {
    id: 'pavilion-house-indore',
    slug: 'pavilion-house-indore',
    businessName: 'The Pavilion House',
    category: 'Venues',
    serviceSlug: 'venues',
    location: 'Orai, Jalaun, Uttar Pradesh',
    isDemo: true,
    startingPrice: 'On enquiry · Demo estimate from ₹1,10,000',
    capacity: '40 to 250 guests',
    description:
      'Sunlit glass conservatory and contemporary ballroom crafted for milestone birthdays, engagements, baby showers, and executive corporate evenings.',
    servicesOffered: [
      'Daylight glasshouse pavilion',
      'Acoustically treated ballroom',
      'In-house AV & stage rigging',
      'Valet & private VIP lounge',
    ],
    images: [MEDIA.birthdaySoiree, MEDIA.corporateGala, MEDIA.intimateDinner],
  },
  {
    id: 'meridian-stage-production',
    slug: 'meridian-stage-production',
    businessName: 'Meridian Stage & Sound',
    category: 'Entertainment',
    serviceSlug: 'entertainment',
    location: 'Konch, Jalaun, Uttar Pradesh',
    isDemo: true,
    startingPrice: 'On enquiry · Demo estimate from ₹60,000',
    capacity: 'Sangeets, galas & conferences',
    description:
      'Integrated lighting, acoustic engineering, live musician curation, and stage production for seamless Sangeet nights and corporate award galas.',
    servicesOffered: [
      'Architectural uplighting & stage fabrication',
      'Concert-grade audio & LED walls',
      'Acoustic duos, folk artists & DJs',
      'On-site technical show director',
    ],
    images: [MEDIA.corporateGala, MEDIA.heroWedding, MEDIA.intimateDinner],
  },
];