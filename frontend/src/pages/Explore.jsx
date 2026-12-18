import { useEffect, useMemo, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { EVENT_STORIES, INSPIRATION_COLLECTIONS, TRENDING_EVENTS } from '../data/events';
import { SERVICE_CATEGORIES } from '../data/services';
import { DEMO_VENDORS } from '../data/vendors';
import { catalogService } from '../services/catalogService';
import EventCard from '../components/common/EventCard';
import CategoryCard from '../components/common/CategoryCard';
import VendorCard from '../components/common/VendorCard';
import Button from '../components/common/Button';

const TABS = [
  { id: 'all', label: 'All Discovery' },
  { id: 'events', label: 'Event Ideas' },
  { id: 'services', label: 'Services' },
  { id: 'collections', label: 'Collections' },
  { id: 'vendors', label: 'Orai Showcase' },
];

export default function Explore() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'all';
  const [query, setQuery] = useState('');
  const [liveVendors, setLiveVendors] = useState([]);

  useEffect(() => {
    catalogService
      .getPublicVendors()
      .then((res) => setLiveVendors(res.vendors || []))
      .catch(() => setLiveVendors([]));
  }, []);

  const allVendors = useMemo(() => {
    const mappedLive = liveVendors.map((v) => ({
      id: v.id || v._id,
      slug: v.slug,
      businessName: v.businessName,
      category: v.vendorType || v.category || 'Vendor',
      serviceSlug: String(v.vendorType || v.category || 'vendors').toLowerCase(),
      location: v.city || v.location || 'Indore',
      isDemo: Boolean(v.isDemo),
      startingPrice: v.pricing?.displayLabel || 'Pricing shared on enquiry',
      capacity: `Team ${v.teamSize || 1}+`,
      description: v.description,
      servicesOffered: v.servicesSummary || [],
      images:
        v.portfolio && v.portfolio.length
          ? v.portfolio.map((p) => (typeof p === 'string' ? p : p.url)).filter(Boolean)
          : [DEMO_VENDORS[0].images[0]],
    }));
    return mappedLive.length > 0 ? mappedLive : DEMO_VENDORS;
  }, [liveVendors]);

  const q = query.trim().toLowerCase();

  const filteredEvents = useMemo(
    () =>
      TRENDING_EVENTS.filter(
        (ev) =>
          !q ||
          ev.title.toLowerCase().includes(q) ||
          ev.category.toLowerCase().includes(q) ||
          ev.location.toLowerCase().includes(q) ||
          ev.description.toLowerCase().includes(q)
      ),
    [q]
  );

  const filteredServices = useMemo(
    () =>
      SERVICE_CATEGORIES.filter(
        (srv) =>
          !q ||
          srv.name.toLowerCase().includes(q) ||
          srv.fullTitle.toLowerCase().includes(q) ||
          srv.shortDesc.toLowerCase().includes(q)
      ),
    [q]
  );

  const filteredCollections = useMemo(
    () =>
      INSPIRATION_COLLECTIONS.filter(
        (col) =>
          !q ||
          col.title.toLowerCase().includes(q) ||
          col.subtitle.toLowerCase().includes(q)
      ),
    [q]
  );

  const filteredVendors = useMemo(
    () =>
      allVendors.filter(
        (v) =>
          !q ||
          v.businessName.toLowerCase().includes(q) ||
          v.category.toLowerCase().includes(q) ||
          v.location.toLowerCase().includes(q)
      ),
    [allVendors, q]
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[#E9E2D8]">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#77716A] mb-2">
            Explore Orai Celebrations
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#171717] leading-tight">
            Discover Ideas, Services &amp; Curated Spaces
          </h1>
          <p className="mt-2.5 text-sm sm:text-[15px] text-[#77716A] leading-relaxed">
            Our event team will help you choose and coordinate the right professionals for your celebration.
          </p>
        </div>

        <div className="w-full lg:w-80 relative">
          <Search
            className="w-4 h-4 text-[#77716A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter weddings, venues, catering..."
            aria-label="Filter discovery catalog"
            className="w-full h-11 pl-10 pr-4 rounded-md bg-[#FFFFFF] border border-[#E9E2D8] text-sm text-[#171717] placeholder:text-[#77716A] focus:outline-none focus:border-[#171717]"
          />
        </div>
      </div>

      {/* Event categories strip */}
      <div className="py-5 flex items-center gap-2.5 overflow-x-auto no-scrollbar border-b border-[#E9E2D8]">
        {EVENT_STORIES.map((cat) => (
          <Link
            key={cat.id}
            to={cat.path}
            className="inline-flex items-center gap-2.5 pr-4 pl-1.5 py-1.5 rounded-full bg-[#FFFFFF] border border-[#E9E2D8] hover:border-[#C4A477] transition-colors shrink-0"
          >
            <img
              src={cat.image}
              alt={cat.label}
              referrerPolicy="no-referrer"
              className="w-7 h-7 rounded-full object-cover"
            />
            <span className="text-xs font-medium text-[#171717] whitespace-nowrap">
              {cat.label}
            </span>
          </Link>
        ))}
      </div>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Explore sections"
        className="mt-6 mb-8 flex items-center gap-2 overflow-x-auto no-scrollbar"
      >
        {TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSearchParams(tab.id === 'all' ? {} : { tab: tab.id })}
              className={`min-h-[40px] px-4 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-[#171717] text-[#FFFFFF] border-[#171717]'
                  : 'bg-[#FFFFFF] text-[#77716A] border-[#E9E2D8] hover:text-[#171717]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {(activeTab === 'all' || activeTab === 'events') && (
        <section className="mb-14">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-serif text-2xl font-medium text-[#171717]">
              Event Inspiration
            </h2>
            <span className="text-xs text-[#77716A] tabular-nums">
              {filteredEvents.length} looks
            </span>
          </div>
          {filteredEvents.length === 0 ? (
            <p className="text-sm text-[#77716A] py-8">No inspiration cards match "{query}".</p>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
              {filteredEvents.map((ev) => (
                <EventCard key={ev.id} event={ev} />
              ))}
            </div>
          )}
        </section>
      )}

      {(activeTab === 'all' || activeTab === 'services') && (
        <section className="mb-14 pt-10 border-t border-[#E9E2D8]">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-serif text-2xl font-medium text-[#171717]">
              Managed Services
            </h2>
            <span className="text-xs text-[#77716A] tabular-nums">
              {filteredServices.length} categories
            </span>
          </div>
          {filteredServices.length === 0 ? (
            <p className="text-sm text-[#77716A] py-8">No services match "{query}".</p>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
              {filteredServices.map((srv) => (
                <CategoryCard
                  key={srv.slug}
                  title={srv.name}
                  subtitle={srv.shortDesc}
                  image={srv.image}
                  to={`/services/${srv.slug}`}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {(activeTab === 'all' || activeTab === 'collections') && (
        <section className="mb-14 pt-10 border-t border-[#EAE2D5]">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-serif text-2xl font-medium text-[#171717]">
              Event Inspiration Collections
            </h2>
            <span className="text-xs text-[#77716A] tabular-nums">
              {filteredCollections.length} collections
            </span>
          </div>
          {filteredCollections.length === 0 ? (
            <p className="text-sm text-[#77716A] py-8">No collections match "{query}".</p>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
              {filteredCollections.map((col) => (
                <CategoryCard
                  key={col.id}
                  title={col.title}
                  subtitle={col.subtitle}
                  meta={col.itemCount}
                  image={col.image}
                  to={`/events/${col.categorySlug}`}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {(activeTab === 'all' || activeTab === 'vendors') && (
        <section className="pt-10 border-t border-[#E9E2D8]">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
            <div>
              <h2 className="font-serif text-2xl font-medium text-[#171717]">
                Orai Venues &amp; Service Showcase
              </h2>
              <p className="mt-1 text-xs text-[#77716A]">
                Representative Orai demo listings alongside curated partner submissions. Live availability is confirmed by your planner.
              </p>
            </div>
            <Button to="/plan" variant="primary" size="sm">
              Request Custom Shortlist
            </Button>
          </div>
          {filteredVendors.length === 0 ? (
            <p className="text-sm text-[#77716A] py-8">No venues or partners match "{query}".</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredVendors.map((v) => (
                <VendorCard key={v.slug || v.id} vendor={v} />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
