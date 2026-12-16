/**
 * Authoritative backend estimation & quotation calculation engine.
 * Never trusts client-submitted prices or totals.
 */

const VENUE_BASE_RATES = {
  Garden: 140000,
  Banquet: 115000,
  'Community Hall': 55000,
  Resort: 240000,
  Farmhouse: 135000,
  'Guest House': 65000,
};

const TENT_TYPE_RATES = {
  None: 0,
  'Standard Canopy': 28000,
  'German Hangar': 95000,
  'Waterproof Pagoda': 62000,
  'Rajasthani Shamiyana': 45000,
};

const STAGE_SIZE_RATES = {
  Compact: 32000,
  Standard: 65000,
  Grand: 125000,
};

const FLORAL_RATES = {
  None: 0,
  'Artificial Flowers': 25000,
  'Mixed Seasonal': 55000,
  'Fresh Luxury Florals': 115000,
};

const CUISINE_PLATE_RATES = {
  'Traditional Malwa & Indian': 850,
  'Multi-Cuisine Veg Banquet': 1150,
  'Jain Special Satvik': 1050,
  'Royal Indian & Live Counters': 1550,
  'Mixed Veg & Non-Veg': 1750,
};

export function calculateCustomEstimate(input = {}) {
  const guests = Math.max(10, Math.min(20000, Number(input.guestCount) || 150));
  const functionsCount = Math.max(1, Math.min(10, Number(input.numberOfFunctions) || 1));

  const items = [];
  const warnings = [];

  // 1. Venue
  const venueType = input.venue?.venueType || 'Banquet';
  const venueRate = VENUE_BASE_RATES[venueType] ?? 100000;
  if (input.venue?.includeVenue !== false) {
    items.push({
      itemName: `${venueType} Venue (${input.venue?.indoorOutdoor || 'BOTH'})`,
      category: 'Venue',
      quantity: functionsCount,
      unit: 'function',
      unitPrice: venueRate,
      subtotal: venueRate * functionsCount,
    });
  } else {
    warnings.push('No venue included: confirm you already have a private property or booked venue.');
  }

  // 2. Tent & Seating
  const tentType = input.tent?.tentType || 'Standard Canopy';
  const tentRate = TENT_TYPE_RATES[tentType] ?? 0;
  if (tentRate > 0) {
    items.push({
      itemName: `${tentType}${input.tent?.waterproofing ? ' (Waterproofed)' : ''}`,
      category: 'Tent & Seating',
      quantity: 1,
      unit: 'setup',
      unitPrice: tentRate + (input.tent?.waterproofing ? 18000 : 0) + (input.tent?.flooring ? 15000 : 0),
      subtotal: tentRate + (input.tent?.waterproofing ? 18000 : 0) + (input.tent?.flooring ? 15000 : 0),
    });
  } else if (input.venue?.indoorOutdoor === 'OUTDOOR' || venueType === 'Garden' || venueType === 'Farmhouse') {
    warnings.push('Outdoor venue selected without tent/canopy weather contingency.');
  }

  const chairs = Math.max(0, Number(input.tent?.chairs ?? guests));
  if (chairs > 0) {
    items.push({
      itemName: 'Banquet Chairs & Dining Tables',
      category: 'Tent & Seating',
      quantity: chairs,
      unit: 'guest seat',
      unitPrice: 75,
      subtotal: chairs * 75,
    });
  }

  // 3. Stage & Decoration
  const stageSize = input.decor?.stageSize || 'Standard';
  const floralType = input.decor?.floralType || 'Mixed Seasonal';
  const stageBase = STAGE_SIZE_RATES[stageSize] ?? 65000;
  const floralBase = FLORAL_RATES[floralType] ?? 55000;
  const extrasDecor =
    (input.decor?.mandap ? 38000 : 0) +
    (input.decor?.entryGate ? 22000 : 0) +
    (input.decor?.photoBooth ? 16000 : 0);

  if (stageBase + floralBase + extrasDecor > 0) {
    items.push({
      itemName: `${stageSize} Stage & ${floralType} Decor`,
      category: 'Stage & Decoration',
      quantity: 1,
      unit: 'package',
      unitPrice: stageBase + floralBase + extrasDecor,
      subtotal: stageBase + floralBase + extrasDecor,
    });
  }

  // 4. Sound & Lighting
  const soundCost =
    (input.soundLight?.dj ? 22000 : 0) +
    (input.soundLight?.ledWall ? 42000 : 0) +
    (input.soundLight?.ambientLighting ? 26000 : 0) +
    (input.soundLight?.generator ? 18000 : 0);

  if (soundCost > 0) {
    items.push({
      itemName: 'Sound, Lighting & Backup Power',
      category: 'Sound & Lighting',
      quantity: functionsCount,
      unit: 'function',
      unitPrice: soundCost,
      subtotal: soundCost * functionsCount,
    });
  } else {
    warnings.push('No sound, lighting, or backup generator selected.');
  }

  // 5. Food & Catering
  const cuisine = input.food?.cuisine || 'Multi-Cuisine Veg Banquet';
  const plateRate = CUISINE_PLATE_RATES[cuisine] ?? 1150;
  const liveCounters = Math.max(0, Number(input.food?.liveCountersCount || 0));
  const perPlateTotal = plateRate + liveCounters * 120;
  if (input.food?.includeFood !== false) {
    items.push({
      itemName: `${cuisine} (${liveCounters} live counter${liveCounters === 1 ? '' : 's'})`,
      category: 'Catering & Food',
      quantity: guests * functionsCount,
      unit: 'plate',
      unitPrice: perPlateTotal,
      subtotal: guests * functionsCount * perPlateTotal,
    });
  } else {
    warnings.push('Catering is not included in this estimate.');
  }

  // 6. Staffing
  const recommendedWaiters = Math.max(4, Math.ceil(guests / 20));
  const waiters = Number(input.staffing?.waiters ?? recommendedWaiters);
  const security = Number(input.staffing?.security ?? (guests > 150 ? 4 : 2));
  const cleaners = Number(input.staffing?.cleaners ?? Math.max(2, Math.ceil(guests / 100)));
  const hasEventManager = input.staffing?.eventManager !== false;

  if (waiters > 0) {
    items.push({
      itemName: 'Trained Waiters & Serving Staff',
      category: 'Staffing',
      quantity: waiters * functionsCount,
      unit: 'shift',
      unitPrice: 1400,
      subtotal: waiters * functionsCount * 1400,
    });
  } else if (guests >= 80 && input.food?.includeFood !== false) {
    warnings.push('Large guest count without dedicated serving staff selected.');
  }

  if (security + cleaners > 0) {
    items.push({
      itemName: `Security (${security}) & Housekeeping (${cleaners})`,
      category: 'Staffing',
      quantity: (security + cleaners) * functionsCount,
      unit: 'shift',
      unitPrice: 1200,
      subtotal: (security + cleaners) * functionsCount * 1200,
    });
  }

  if (hasEventManager) {
    items.push({
      itemName: 'Dedicated Event Manager & Run-Sheet Supervision',
      category: 'Coordination',
      quantity: functionsCount,
      unit: 'function',
      unitPrice: 18000,
      subtotal: 18000 * functionsCount,
    });
  }

  // 7. Transportation
  const sedans = Number(input.transport?.sedans || 0);
  const suvs = Number(input.transport?.suvs || 0);
  const luxuryCars = Number(input.transport?.luxuryCars || 0);
  const buses = Number(input.transport?.buses || 0);
  const transportTotal = sedans * 3500 + suvs * 5500 + luxuryCars * 18000 + buses * 22000;
  if (transportTotal > 0) {
    items.push({
      itemName: `Guest Fleet (${sedans} Sedan, ${suvs} SUV, ${luxuryCars} Luxury, ${buses} Bus)`,
      category: 'Transportation',
      quantity: 1,
      unit: 'day',
      unitPrice: transportTotal,
      subtotal: transportTotal,
    });
  }

  // 8. Media & Extras
  const mediaTotal =
    (input.media?.photography ? 45000 : 0) +
    (input.media?.cinematicVideo ? 55000 : 0) +
    (input.media?.drone ? 18000 : 0) +
    (input.media?.makeup ? 28000 : 0);

  if (mediaTotal > 0) {
    items.push({
      itemName: 'Photography, Video & Styling Package',
      category: 'Media & Styling',
      quantity: functionsCount,
      unit: 'function',
      unitPrice: mediaTotal,
      subtotal: mediaTotal * functionsCount,
    });
  }

  const subtotal = items.reduce((s, item) => s + item.subtotal, 0);
  const discount = 0;
  const taxes = Math.round(subtotal * 0.18);
  const additionalCharges = 0;
  const estimatedTotal = subtotal - discount + taxes + additionalCharges;

  const guestEstimates = {
    totalGuests: guests,
    recommendedSeats: Math.ceil(guests * 0.85),
    estimatedFoodPlatesWithBuffer: Math.ceil(guests * 1.1),
    recommendedWaiters,
    estimatedParkingSlots: Math.ceil(guests / 3.5),
    label: 'Estimates for planning guidance only; final quantities are confirmed on quotation.',
  };

  return {
    isEstimate: true,
    items,
    subtotal,
    discount,
    taxes,
    additionalCharges,
    estimatedTotal,
    missingEssentialsWarnings: warnings,
    guestEstimates,
  };
}

export function recalculateQuotationVersion(input = {}) {
  const rawItems = Array.isArray(input.items) ? input.items : [];
  const items = rawItems.map((item) => {
    const quantity = Math.max(1, Number(item.quantity) || 1);
    const unitPrice = Math.max(0, Number(item.unitPrice) || 0);
    const vendorCost = Math.max(0, Number(item.vendorCost) || 0);
    return {
      itemName: String(item.itemName || 'Service Item').trim(),
      category: String(item.category || 'General').trim(),
      vendorId: item.vendorId || null,
      vendorCost,
      quantity,
      unit: String(item.unit || 'unit').trim(),
      unitPrice,
      subtotal: quantity * unitPrice,
    };
  });

  const subtotal = items.reduce((sum, i) => sum + i.subtotal, 0);
  const vendorCostTotal = items.reduce((sum, i) => sum + i.vendorCost * i.quantity, 0);
  const platformFee = Math.max(0, Number(input.platformFee) || 0);
  const discount = Math.max(0, Number(input.discount) || 0);
  const additionalCharges = Math.max(0, Number(input.additionalCharges) || 0);
  const taxableBase = Math.max(0, subtotal + platformFee + additionalCharges - discount);
  const taxes =
    input.taxRatePercent !== undefined
      ? Math.round((taxableBase * Math.max(0, Number(input.taxRatePercent) || 0)) / 100)
      : Math.max(0, Number(input.taxes) || 0);

  const grandTotal = Math.max(0, taxableBase + taxes);

  return {
    items,
    subtotal,
    vendorCostTotal,
    platformFee,
    discount,
    taxes,
    additionalCharges,
    grandTotal,
  };
}
