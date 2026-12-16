import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AlertTriangle, Check, SlidersHorizontal, Sparkles } from 'lucide-react';
import { catalogService } from '../services/catalogService';
import Button from '../components/common/Button';

export default function PackagesPage() {
  const { slug } = useParams();
  const navigate = useNavigate();

  const [tab, setTab] = useState(slug === 'custom-builder' ? 'builder' : 'ready');
  const [packages, setPackages] = useState([]);
  const [selectedPkg, setSelectedPkg] = useState(null);
  const [loading, setLoading] = useState(true);

  const [builder, setBuilder] = useState({
    guestCount: 250,
    numberOfFunctions: 2,
    venue: { includeVenue: true, venueType: 'Garden', indoorOutdoor: 'BOTH' },
    tent: { tentType: 'Waterproof Pagoda', waterproofing: true, flooring: true, chairs: 250 },
    decor: { stageSize: 'Standard', floralType: 'Mixed Seasonal', mandap: true, entryGate: true, photoBooth: false },
    soundLight: { dj: true, ledWall: false, ambientLighting: true, generator: true },
    food: { includeFood: true, cuisine: 'Multi-Cuisine Veg Banquet', liveCountersCount: 2 },
    staffing: { waiters: 13, security: 4, cleaners: 3, eventManager: true },
    transport: { sedans: 2, suvs: 1, luxuryCars: 0, buses: 0 },
    media: { photography: true, cinematicVideo: true, drone: false, makeup: true },
  });

  const [estimate, setEstimate] = useState(null);
  const [estimating, setEstimating] = useState(false);

  useEffect(() => {
    setLoading(true);
    catalogService
      .getPackages()
      .then((res) => {
        const list = res.packages || [];
        setPackages(list);
        if (slug && slug !== 'custom-builder') {
          const match = list.find((p) => p.slug === slug || p.id === slug);
          setSelectedPkg(match || list[0] || null);
        } else {
          setSelectedPkg(list[0] || null);
        }
      })
      .finally(() => setLoading(false));
  }, [slug]);

  useEffect(() => {
    setEstimating(true);
    const timer = setTimeout(() => {
      catalogService
        .calculateCustomEstimate(builder)
        .then((res) => setEstimate(res.estimate))
        .catch(() => {})
        .finally(() => setEstimating(false));
    }, 200);
    return () => clearTimeout(timer);
  }, [builder]);

  const handleStartEnquiryWithBuilder = () => {
    sessionStorage.setItem(
      'utsava_custom_builder_draft',
      JSON.stringify({ builder, estimate })
    );
    navigate('/plan?from=builder');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="pb-6 border-b border-[#E9E2D8] flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#77716A]">
            Indicative Starting Points · Customized &amp; Confirmed via Quotation
          </p>
          <h1 className="mt-1 font-serif text-3xl sm:text-4xl font-medium text-[#171717]">
            Wedding Packages &amp; Custom Builder
          </h1>
          <p className="mt-2 text-sm text-[#77716A] max-w-2xl">
            Compare ready-made celebration packages with complete inclusion specs, or configure every element from tenting and waiters to menus and fleet.
          </p>
        </div>
        <div role="tablist" aria-label="Package view" className="inline-flex p-1 rounded-lg bg-[#FFFFFF] border border-[#E9E2D8]">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'ready'}
            onClick={() => setTab('ready')}
            className={`px-4 h-9 rounded-md text-xs font-medium cursor-pointer ${
              tab === 'ready' ? 'bg-[#171717] text-[#FFFFFF]' : 'text-[#77716A]'
            }`}
          >
            Ready-Made Packages
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'builder'}
            onClick={() => setTab('builder')}
            className={`px-4 h-9 rounded-md text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
              tab === 'builder' ? 'bg-[#171717] text-[#FFFFFF]' : 'text-[#77716A]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Custom Package Builder</span>
          </button>
        </div>
      </div>

      {tab === 'ready' ? (
        <div className="mt-8 space-y-8">
          {loading ? (
            <p className="text-sm text-[#77716A]">Loading packages...</p>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {packages.map((pkg) => {
                  const isSelected = (selectedPkg?.id || selectedPkg?._id) === (pkg.id || pkg._id);
                  return (
                    <div
                      key={pkg.id || pkg._id}
                      className={`bg-[#FFFFFF] rounded-xl border p-5 flex flex-col ${
                        isSelected ? 'border-[#171717] ring-1 ring-[#171717]' : 'border-[#E9E2D8]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2.5 py-0.5 rounded-full bg-[#F7F3EC] text-[11px] font-semibold text-[#171717]">
                          {pkg.tier}
                        </span>
                        {pkg.isDemo && (
                          <span className="text-[10px] font-medium text-[#77716A]">Demo · Indicative</span>
                        )}
                      </div>
                      <h2 className="mt-3 font-serif text-xl text-[#171717]">{pkg.name}</h2>
                      <p className="mt-1 text-xs text-[#77716A]">{pkg.designedFor}</p>
                      <p className="mt-3 text-lg font-semibold text-[#171717]">{pkg.illustrativePriceBand}</p>
                      <p className="text-[11px] text-[#77716A]">
                        Includes {pkg.includedGuestCount} guests · {pkg.numberOfFunctions} function(s) · {pkg.eventDuration}
                      </p>

                      <ul className="mt-4 space-y-1.5 text-xs text-[#171717]/85 flex-1">
                        {(pkg.inclusions || []).slice(0, 4).map((inc) => (
                          <li key={inc} className="flex items-start gap-1.5">
                            <Check className="w-3.5 h-3.5 text-[#C4A477] shrink-0 mt-0.5" />
                            <span>{inc}</span>
                          </li>
                        ))}
                      </ul>

                      <div className="mt-5 pt-4 border-t border-[#E9E2D8] flex gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedPkg(pkg)}
                          className="flex-1 h-9 rounded-md border border-[#E9E2D8] text-xs font-medium hover:bg-[#F7F3EC] cursor-pointer"
                        >
                          Full Specs
                        </button>
                        <Button
                          to={`/plan?packageId=${pkg.id || pkg._id}&packageName=${encodeURIComponent(pkg.name)}`}
                          variant="primary"
                          className="flex-1 text-xs"
                        >
                          Request Quote
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {selectedPkg && (
                <section className="bg-[#FFFFFF] border border-[#E9E2D8] rounded-2xl p-6 sm:p-8">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E9E2D8]">
                    <div>
                      <p className="text-xs font-medium text-[#C4A477]">Complete Package Specification (Indicative)</p>
                      <h3 className="font-serif text-2xl text-[#171717]">{selectedPkg.name}</h3>
                    </div>
                    <Button
                      to={`/plan?packageId=${selectedPkg.id || selectedPkg._id}&packageName=${encodeURIComponent(selectedPkg.name)}`}
                      variant="primary"
                    >
                      Customize &amp; Request Quotation
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-6 text-xs">
                    {[
                      ['Included Guests', `${selectedPkg.includedGuestCount} guests`],
                      ['Additional Guest Rate', selectedPkg.additionalGuestPerPersonRate ? `₹${selectedPkg.additionalGuestPerPersonRate} / guest (indicative)` : 'To be confirmed'],
                      ['Functions & Duration', `${selectedPkg.numberOfFunctions} function(s) · ${selectedPkg.eventDuration}`],
                      ['Venue Inclusion', selectedPkg.venueInclusion],
                      ['Tent Area', selectedPkg.tentArea],
                      ['Stage Dimensions', selectedPkg.stageDimensions],
                      ['Furniture Quantities', selectedPkg.furnitureQuantities],
                      ['Decoration Spec', selectedPkg.decorationSpec],
                      ['Menu & Dish Count', selectedPkg.menuDishCount],
                      ['Serving Format', selectedPkg.foodServingFormat],
                      ['Catering Team', selectedPkg.cateringTeam],
                      ['Service Staff Count', selectedPkg.serviceStaffCount],
                      ['Vehicles & Travel', `${selectedPkg.vehiclesSpec} · ${selectedPkg.travelDistanceDuration}`],
                      ['Photography / Video', selectedPkg.photographyVideoInclusion],
                      ['Accommodation', selectedPkg.accommodationInclusion],
                      ['Transportation', selectedPkg.transportationInclusion],
                      ['Power Backup', selectedPkg.powerBackup],
                      ['Toilets & Water', selectedPkg.toiletsAndWater],
                      ['Cleaning & Security', selectedPkg.cleaningAndSecurity],
                      ['Taxes & Overtime', `${selectedPkg.taxesNote}. ${selectedPkg.overtimeChargesNote}`],
                      ['Damage Deposit & Cancellation', `${selectedPkg.damageDepositNote}. ${selectedPkg.cancellationPolicy}`],
                      ['Weather Contingency & Validity', `${selectedPkg.weatherContingency}. ${selectedPkg.validityDate}`],
                    ].map(([label, val]) => (
                      <div key={label} className="p-3 rounded-lg bg-[#F7F3EC]/60 border border-[#E9E2D8]">
                        <p className="text-[11px] font-semibold text-[#171717]">{label}</p>
                        <p className="mt-1 text-[#77716A]">{val || 'Not specified'}</p>
                      </div>
                    ))}
                  </div>

                  <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div className="p-4 rounded-xl border border-[#E9E2D8]">
                      <p className="font-semibold text-[#171717] mb-2">Included Highlights</p>
                      <ul className="space-y-1 text-[#77716A]">
                        {(selectedPkg.inclusions || []).map((i) => <li key={i}>• {i}</li>)}
                      </ul>
                    </div>
                    <div className="p-4 rounded-xl border border-[#E9E2D8]">
                      <p className="font-semibold text-[#171717] mb-2">Exclusions &amp; Notes</p>
                      <ul className="space-y-1 text-[#77716A]">
                        {(selectedPkg.exclusions || []).map((e) => <li key={e}>• {e}</li>)}
                      </ul>
                    </div>
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      ) : (
        /* Interactive Custom Package Builder */
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-5">
            {/* Core Scale */}
            <div className="bg-[#FFFFFF] border border-[#E9E2D8] rounded-xl p-5 space-y-4">
              <h2 className="font-serif text-xl text-[#171717]">1. Guest Scale &amp; Functions</h2>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="cb-guests" className="block text-xs font-medium mb-1">Total Guests</label>
                  <input
                    id="cb-guests"
                    type="number"
                    min="10"
                    max="10000"
                    value={builder.guestCount}
                    onChange={(e) => {
                      const val = Math.max(10, Number(e.target.value) || 10);
                      setBuilder((b) => ({
                        ...b,
                        guestCount: val,
                        tent: { ...b.tent, chairs: val },
                        staffing: { ...b.staffing, waiters: Math.max(4, Math.ceil(val / 20)) },
                      }));
                    }}
                    className="w-full h-10 px-3 rounded-md border border-[#E9E2D8] text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="cb-fn" className="block text-xs font-medium mb-1">Number of Functions</label>
                  <input
                    id="cb-fn"
                    type="number"
                    min="1"
                    max="10"
                    value={builder.numberOfFunctions}
                    onChange={(e) => setBuilder((b) => ({ ...b, numberOfFunctions: Math.max(1, Number(e.target.value) || 1) }))}
                    className="w-full h-10 px-3 rounded-md border border-[#E9E2D8] text-sm"
                  />
                </div>
              </div>
            </div>

            {/* Venue & Tent */}
            <div className="bg-[#FFFFFF] border border-[#E9E2D8] rounded-xl p-5 space-y-4">
              <h2 className="font-serif text-xl text-[#171717]">2. Venue, Tent &amp; Seating</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <label className="flex items-center gap-2 col-span-full cursor-pointer">
                  <input
                    type="checkbox"
                    checked={builder.venue.includeVenue}
                    onChange={(e) => setBuilder((b) => ({ ...b, venue: { ...b.venue, includeVenue: e.target.checked } }))}
                    className="w-4 h-4 accent-[#171717]"
                  />
                  <span>Include Venue Sourcing</span>
                </label>
                <div>
                  <label className="block font-medium mb-1">Venue Type</label>
                  <select
                    value={builder.venue.venueType}
                    onChange={(e) => setBuilder((b) => ({ ...b, venue: { ...b.venue, venueType: e.target.value } }))}
                    className="w-full h-10 px-2.5 rounded-md border border-[#E9E2D8] bg-[#FFFFFF]"
                  >
                    {['Garden', 'Banquet', 'Community Hall', 'Resort', 'Farmhouse', 'Guest House'].map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium mb-1">Setting</label>
                  <select
                    value={builder.venue.indoorOutdoor}
                    onChange={(e) => setBuilder((b) => ({ ...b, venue: { ...b.venue, indoorOutdoor: e.target.value } }))}
                    className="w-full h-10 px-2.5 rounded-md border border-[#E9E2D8] bg-[#FFFFFF]"
                  >
                    <option value="BOTH">Indoor + Outdoor</option>
                    <option value="OUTDOOR">Outdoor</option>
                    <option value="INDOOR">Indoor</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium mb-1">Tent Type</label>
                  <select
                    value={builder.tent.tentType}
                    onChange={(e) => setBuilder((b) => ({ ...b, tent: { ...b.tent, tentType: e.target.value } }))}
                    className="w-full h-10 px-2.5 rounded-md border border-[#E9E2D8] bg-[#FFFFFF]"
                  >
                    {['None', 'Standard Canopy', 'Waterproof Pagoda', 'German Hangar', 'Rajasthani Shamiyana'].map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex flex-wrap gap-4 text-xs">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={builder.tent.waterproofing} onChange={(e) => setBuilder((b) => ({ ...b, tent: { ...b.tent, waterproofing: e.target.checked } }))} className="w-4 h-4 accent-[#171717]" />
                  <span>Waterproofing</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={builder.tent.flooring} onChange={(e) => setBuilder((b) => ({ ...b, tent: { ...b.tent, flooring: e.target.checked } }))} className="w-4 h-4 accent-[#171717]" />
                  <span>Wooden Flooring &amp; Carpet</span>
                </label>
              </div>
            </div>

            {/* Decor, Sound & Lighting */}
            <div className="bg-[#FFFFFF] border border-[#E9E2D8] rounded-xl p-5 space-y-4">
              <h2 className="font-serif text-xl text-[#171717]">3. Stage, Decor, Sound &amp; Lighting</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block font-medium mb-1">Stage Size</label>
                  <select
                    value={builder.decor.stageSize}
                    onChange={(e) => setBuilder((b) => ({ ...b, decor: { ...b.decor, stageSize: e.target.value } }))}
                    className="w-full h-10 px-2.5 rounded-md border border-[#E9E2D8] bg-[#FFFFFF]"
                  >
                    {['Compact', 'Standard', 'Grand'].map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-medium mb-1">Floral Style</label>
                  <select
                    value={builder.decor.floralType}
                    onChange={(e) => setBuilder((b) => ({ ...b, decor: { ...b.decor, floralType: e.target.value } }))}
                    className="w-full h-10 px-2.5 rounded-md border border-[#E9E2D8] bg-[#FFFFFF]"
                  >
                    {['None', 'Artificial Flowers', 'Mixed Seasonal', 'Fresh Luxury Florals'].map((f) => <option key={f} value={f}>{f}</option>)}
                  </select>
                </div>
              </div>
              <div className="flex flex-wrap gap-4 text-xs">
                {[
                  ['decor', 'mandap', 'Mandap Setup'],
                  ['decor', 'entryGate', 'Entry Gate & Walkway'],
                  ['decor', 'photoBooth', 'Photo Booth'],
                  ['soundLight', 'dj', 'DJ & Speakers'],
                  ['soundLight', 'ledWall', 'LED Wall'],
                  ['soundLight', 'ambientLighting', 'Ambient Lighting'],
                  ['soundLight', 'generator', 'Backup Generator'],
                ].map(([section, key, label]) => (
                  <label key={`${section}.${key}`} className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={builder[section][key]}
                      onChange={(e) =>
                        setBuilder((b) => ({
                          ...b,
                          [section]: { ...b[section], [key]: e.target.checked },
                        }))
                      }
                      className="w-4 h-4 accent-[#171717]"
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Food, Staffing, Transport & Media */}
            <div className="bg-[#FFFFFF] border border-[#E9E2D8] rounded-xl p-5 space-y-4">
              <h2 className="font-serif text-xl text-[#171717]">4. Food, Staffing, Fleet &amp; Media</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <label className="flex items-center gap-2 col-span-full cursor-pointer">
                  <input
                    type="checkbox"
                    checked={builder.food.includeFood}
                    onChange={(e) => setBuilder((b) => ({ ...b, food: { ...b.food, includeFood: e.target.checked } }))}
                    className="w-4 h-4 accent-[#171717]"
                  />
                  <span>Include Catering &amp; Food</span>
                </label>
                <div>
                  <label className="block font-medium mb-1">Cuisine Plan</label>
                  <select
                    value={builder.food.cuisine}
                    onChange={(e) => setBuilder((b) => ({ ...b, food: { ...b.food, cuisine: e.target.value } }))}
                    className="w-full h-10 px-2.5 rounded-md border border-[#E9E2D8] bg-[#FFFFFF]"
                  >
                    {[
                      'Traditional Malwa & Indian',
                      'Multi-Cuisine Veg Banquet',
                      'Jain Special Satvik',
                      'Royal Indian & Live Counters',
                      'Mixed Veg & Non-Veg',
                    ].map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-medium mb-1">Live Counters</label>
                  <input
                    type="number"
                    min="0"
                    max="12"
                    value={builder.food.liveCountersCount}
                    onChange={(e) => setBuilder((b) => ({ ...b, food: { ...b.food, liveCountersCount: Math.max(0, Number(e.target.value) || 0) } }))}
                    className="w-full h-10 px-2.5 rounded-md border border-[#E9E2D8]"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Waiters / Serving Staff</label>
                  <input
                    type="number"
                    min="0"
                    value={builder.staffing.waiters}
                    onChange={(e) => setBuilder((b) => ({ ...b, staffing: { ...b.staffing, waiters: Math.max(0, Number(e.target.value) || 0) } }))}
                    className="w-full h-10 px-2.5 rounded-md border border-[#E9E2D8]"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Buses / Guest Coaches</label>
                  <input
                    type="number"
                    min="0"
                    value={builder.transport.buses}
                    onChange={(e) => setBuilder((b) => ({ ...b, transport: { ...b.transport, buses: Math.max(0, Number(e.target.value) || 0) } }))}
                    className="w-full h-10 px-2.5 rounded-md border border-[#E9E2D8]"
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-4 text-xs">
                {[
                  ['media', 'photography', 'Photography'],
                  ['media', 'cinematicVideo', 'Cinematic Video'],
                  ['media', 'drone', 'Drone (where permitted)'],
                  ['media', 'makeup', 'Bridal Makeup'],
                  ['staffing', 'eventManager', 'Dedicated Event Manager'],
                ].map(([sec, key, label]) => (
                  <label key={`${sec}.${key}`} className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={builder[sec][key]}
                      onChange={(e) => setBuilder((b) => ({ ...b, [sec]: { ...b[sec], [key]: e.target.checked } }))}
                      className="w-4 h-4 accent-[#171717]"
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Live Server-Validated Estimate Summary */}
          <div className="lg:col-span-5">
            <div className="sticky top-20 bg-[#FFFFFF] border border-[#E9E2D8] rounded-2xl p-6 space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#C4A477] flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" /> Server-Calculated Estimate
                  </p>
                  <h2 className="font-serif text-2xl text-[#171717] mt-0.5">Estimated Budget</h2>
                </div>
                {estimating && <span className="text-xs text-[#77716A]">Calculating...</span>}
              </div>

              {estimate?.missingEssentialsWarnings?.length > 0 && (
                <div className="p-3.5 rounded-xl bg-[#C4A477]/15 border border-[#C4A477]/40 space-y-1.5">
                  <p className="text-xs font-semibold text-[#171717] flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-[#8A2C2C]" /> Planning Checks
                  </p>
                  {estimate.missingEssentialsWarnings.map((w) => (
                    <p key={w} className="text-xs text-[#171717]/85">• {w}</p>
                  ))}
                </div>
              )}

              {estimate?.guestEstimates && (
                <div className="grid grid-cols-2 gap-2 text-[11px] bg-[#F7F3EC] p-3 rounded-lg border border-[#E9E2D8]">
                  <span>Est. Seats: <strong>{estimate.guestEstimates.recommendedSeats}</strong></span>
                  <span>Food Buffer Plates: <strong>{estimate.guestEstimates.estimatedFoodPlatesWithBuffer}</strong></span>
                  <span>Recommended Waiters: <strong>{estimate.guestEstimates.recommendedWaiters}</strong></span>
                  <span>Est. Parking Slots: <strong>{estimate.guestEstimates.estimatedParkingSlots}</strong></span>
                </div>
              )}

              <div className="divide-y divide-[#E9E2D8] text-xs max-h-64 overflow-y-auto pr-1">
                {(estimate?.items || []).map((item, i) => (
                  <div key={i} className="py-2 flex items-center justify-between gap-2">
                    <div>
                      <p className="font-medium text-[#171717]">{item.itemName}</p>
                      <p className="text-[11px] text-[#77716A]">
                        {item.quantity} {item.unit} × ₹{Number(item.unitPrice).toLocaleString('en-IN')}
                      </p>
                    </div>
                    <span className="font-semibold text-[#171717] tabular-nums">
                      ₹{Number(item.subtotal).toLocaleString('en-IN')}
                    </span>
                  </div>
                ))}
              </div>

              {estimate && (
                <div className="pt-3 border-t border-[#E9E2D8] space-y-1.5 text-xs">
                  <div className="flex justify-between text-[#77716A]">
                    <span>Subtotal (Indicative)</span>
                    <span>₹{Number(estimate.subtotal).toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between text-[#77716A]">
                    <span>Estimated Taxes (18% GST)</span>
                    <span>₹{Number(estimate.taxes).toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between text-base font-semibold text-[#171717] pt-2 border-t border-[#E9E2D8]">
                    <span>Estimated Total</span>
                    <span>₹{Number(estimate.estimatedTotal).toLocaleString('en-IN')}</span>
                  </div>
                  <p className="text-[11px] text-[#77716A] pt-1">
                    Estimates are planning guidance only. Final prices are confirmed by vendor quotations.
                  </p>
                </div>
              )}

              <Button onClick={handleStartEnquiryWithBuilder} variant="primary" className="w-full">
                Submit Enquiry with This Estimate
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
