import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Users, Car, BedDouble, Zap, Accessibility, Search } from 'lucide-react';
import { catalogService } from '../services/catalogService';
import { getOptimizedImageUrl } from '../utils/imagekit';
import Button from '../components/common/Button';

const VENUE_TYPES = ['Garden', 'Banquet', 'Community Hall', 'Resort', 'Farmhouse', 'Guest House'];

export default function VenuesPage() {
  const [venues, setVenues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({
    q: '',
    city: '',
    venueType: '',
    minCapacity: '',
    indoorOutdoor: '',
    hasParking: false,
    hasRooms: false,
    hasPowerBackup: false,
    isAccessible: false,  
  });

  const loadVenues = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await catalogService.getVenues({
        q: filters.q,
        city: filters.city,
        venueType: filters.venueType,
        minCapacity: filters.minCapacity,
        indoorOutdoor: filters.indoorOutdoor,
        hasParking: filters.hasParking ? 'true' : '',
        hasRooms: filters.hasRooms ? 'true' : '',
        hasPowerBackup: filters.hasPowerBackup ? 'true' : '',
        isAccessible: filters.isAccessible ? 'true' : '',
      });
      setVenues(res.venues || []);
    } catch (err) {
      setError(err.message || 'Could not load venues.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadVenues();
  }, [loadVenues]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="pb-6 border-b border-[#E9E2D8] flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#77716A]">Gardens · Banquets · Resorts · Farmhouses</p>
          <h1 className="mt-1 font-serif text-3xl sm:text-4xl font-medium text-[#171717]">
            Venues &amp; Celebration Spaces
          </h1>
          <p className="mt-2 text-sm text-[#77716A] max-w-2xl">
            Filter spaces by guest capacity, indoor/outdoor layout, parking, rooms, power backup, and accessibility. Availability is confirmed upon enquiry.
          </p>
        </div>
        <Button to="/plan" variant="primary">
          Request Venue Shortlist
        </Button>
      </div>

      {/* Filters connected to MongoDB query parameters */}
      <search className="my-6 bg-[#FFFFFF] border border-[#E9E2D8] rounded-xl p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-[#77716A] absolute left-3 top-3.5" aria-hidden="true" />
            <input
              type="search"
              value={filters.q}
              onChange={(e) => setFilters((p) => ({ ...p, q: e.target.value }))}
              placeholder="Search venue name, road, or facility..."
              aria-label="Search venues"
              className="w-full h-11 pl-9 pr-3 rounded-md border border-[#E9E2D8] text-sm"
            />
          </div>
          <input
            type="text"
            value={filters.city}
            onChange={(e) => setFilters((p) => ({ ...p, city: e.target.value }))}
            placeholder="City (e.g., Orai)"
            aria-label="Filter by city"
            className="h-11 px-3 rounded-md border border-[#E9E2D8] text-sm"
          />
          <select
            value={filters.venueType}
            onChange={(e) => setFilters((p) => ({ ...p, venueType: e.target.value }))}
            aria-label="Filter by venue type"
            className="h-11 px-3 rounded-md border border-[#E9E2D8] text-sm bg-[#FFFFFF]"
          >
            <option value="">All Venue Types</option>
            {VENUE_TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <select
            value={filters.indoorOutdoor}
            onChange={(e) => setFilters((p) => ({ ...p, indoorOutdoor: e.target.value }))}
            aria-label="Filter by indoor or outdoor"
            className="h-11 px-3 rounded-md border border-[#E9E2D8] text-sm bg-[#FFFFFF]"
          >
            <option value="">Indoor &amp; Outdoor</option>
            <option value="INDOOR">Indoor Only</option>
            <option value="OUTDOOR">Outdoor Only</option>
            <option value="BOTH">Indoor + Outdoor</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-[#E9E2D8] text-xs">
          <label className="flex items-center gap-2">
            <span className="text-[#77716A]">Min Guests:</span>
            <input
              type="number"
              min="10"
              placeholder="e.g. 200"
              value={filters.minCapacity}
              onChange={(e) => setFilters((p) => ({ ...p, minCapacity: e.target.value }))}
              className="w-24 h-9 px-2.5 rounded-md border border-[#E9E2D8] text-xs"
            />
          </label>

          {[
            { key: 'hasParking', label: 'Parking' },
            { key: 'hasRooms', label: 'Guest Rooms' },
            { key: 'hasPowerBackup', label: 'Power Backup' },
            { key: 'isAccessible', label: 'Wheelchair Accessible' },
          ].map((chk) => (
            <label key={chk.key} className="inline-flex items-center gap-1.5 cursor-pointer text-[#171717]">
              <input
                type="checkbox"
                checked={filters[chk.key]}
                onChange={(e) => setFilters((p) => ({ ...p, [chk.key]: e.target.checked }))}
                className="w-4 h-4 accent-[#171717]"
              />
              <span>{chk.label}</span>
            </label>
          ))}

          <button
            type="button"
            onClick={() =>
              setFilters({
                q: '',
                city: '',
                venueType: '',
                minCapacity: '',
                indoorOutdoor: '',
                hasParking: false,
                hasRooms: false,
                hasPowerBackup: false,
                isAccessible: false,
              })
            }
            className="ml-auto text-xs underline text-[#77716A] hover:text-[#171717] cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      </search>

      {error && (
        <div role="alert" className="p-4 rounded-xl bg-[#8A2C2C]/10 border border-[#8A2C2C]/30 text-sm text-[#8A2C2C]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-80 rounded-xl bg-[#FFFFFF] border border-[#E9E2D8] animate-pulse" />
          ))}
        </div>
      ) : venues.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#E9E2D8] rounded-xl p-10 text-center">
          <p className="font-serif text-xl text-[#171717]">No matching venues found</p>
          <p className="text-xs text-[#77716A] mt-2">
            Try clearing one or more capacity/facility filters or request a custom venue search from our team.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {venues.map((venue) => (
            <article
              key={venue.id || venue._id}
              className="bg-[#FFFFFF] border border-[#E9E2D8] rounded-xl overflow-hidden flex flex-col"
            >
              <div className="relative aspect-[16/10] bg-[#EAE2D5]">
                {venue.images?.[0] && (
                  <img
                    src={getOptimizedImageUrl(venue.images[0], { width: 640 })}
                    alt={venue.name}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                )}
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#171717]/85 text-[#FFFFFF] text-[11px] font-medium">
                  {venue.venueType} · {venue.indoorOutdoor}
                </span>
                {venue.isDemo && (
                  <span className="absolute top-3 right-3 px-2 py-0.5 rounded bg-[#FFFFFF]/90 text-[#171717] text-[10px] font-semibold">
                    Demo Data
                  </span>
                )}
              </div>

              <div className="p-5 flex-1 flex flex-col">
                <h2 className="font-serif text-xl text-[#171717]">{venue.name}</h2>
                <p className="mt-1 text-xs text-[#77716A] flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#C4A477]" aria-hidden="true" />
                  <span>{venue.location}</span>
                </p>
                <p className="mt-2.5 text-xs text-[#171717]/80 leading-relaxed flex-1">
                  {venue.description}
                </p>

                <div className="mt-4 pt-3 border-t border-[#E9E2D8] grid grid-cols-2 gap-2 text-[11px] text-[#77716A]">
                  <span className="flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" /> {venue.capacityMin}–{venue.capacityMax} guests
                  </span>
                  <span className="flex items-center gap-1">
                    <Car className="w-3.5 h-3.5" /> {venue.parkingCapacity} parking
                  </span>
                  <span className="flex items-center gap-1">
                    <BedDouble className="w-3.5 h-3.5" /> {venue.roomsCount} rooms
                  </span>
                  <span className="flex items-center gap-1">
                    {venue.hasPowerBackup ? <Zap className="w-3.5 h-3.5" /> : <Accessibility className="w-3.5 h-3.5" />}
                    {venue.hasPowerBackup ? 'Power backup' : 'No backup listed'}
                  </span>
                </div>

                <div className="mt-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-[#77716A]">Indicative Price</p>
                    <p className="text-sm font-semibold text-[#171717]">
                      {venue.indicativePrice ? `₹${Number(venue.indicativePrice).toLocaleString('en-IN')}` : 'On enquiry'}
                    </p>
                  </div>
                  <Link
                    to={`/plan?venue=${encodeURIComponent(venue.name)}&city=${encodeURIComponent(venue.city)}`}
                    className="h-9 px-3.5 inline-flex items-center justify-center rounded-md bg-[#171717] text-[#FFFFFF] text-xs font-medium hover:bg-[#2b2b2b]"
                  >
                    Enquire Availability
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
