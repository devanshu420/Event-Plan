import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { MapPin, Sparkles, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { catalogService } from '../services/catalogService';
import EventStories from '../components/home/EventStories';
import SectionHeading from '../components/common/SectionHeading';
import CategoryCard from '../components/common/CategoryCard';
import EventCard from '../components/common/EventCard';
import VendorCard from '../components/common/VendorCard';
import SearchBar from '../components/common/SearchBar';
import Button from '../components/common/Button';

export default function Explore() {
  const { selectedCity } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();

  const [homepageData, setHomepageData] = useState(null);
  const [categories, setCategories] = useState([]);
  const [weddingFunctions, setWeddingFunctions] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState(searchParams.get('q') || '');

  const activeTab = searchParams.get('tab') || 'all';

  useEffect(() => {
    setQuery(searchParams.get('q') || '');
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    setLoading(true);

    Promise.all([
      catalogService.getHomepage(selectedCity).catch(() => null),
      catalogService.getVendorCategories({ includeSubcategories: 'true' }).catch(() => ({ categories: [] })),
      catalogService.getWeddingFunctions().catch(() => ({ weddingFunctions: [] })),
      catalogService.getPublicVendors({ limit: 12, city: selectedCity === 'All Cities' ? '' : selectedCity }).catch(() => ({ vendors: [] })),
    ])
      .then(([homeRes, catRes, fnRes, vendorRes]) => {
        if (!active) return;
        setHomepageData(homeRes);
        setCategories(catRes?.categories || homeRes?.categories || []);
        setWeddingFunctions(fnRes?.weddingFunctions || homeRes?.weddingFunctions || []);
        setVendors(vendorRes?.vendors || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedCity]);

  const stories = homepageData?.stories || [];
  const trendingEvents = homepageData?.trendingEvents || [];
  const collections = homepageData?.collections || [];

  const q = query.trim().toLowerCase();

  const filteredCategories = useMemo(
    () =>
      !q
        ? categories
        : categories.filter(
            (c) =>
              c.name?.toLowerCase().includes(q) ||
              c.description?.toLowerCase().includes(q) ||
              c.slug?.toLowerCase().includes(q)
          ),
    [categories, q]
  );

  const filteredFunctions = useMemo(
    () =>
      !q
        ? weddingFunctions
        : weddingFunctions.filter(
            (fn) => fn.name?.toLowerCase().includes(q) || fn.description?.toLowerCase().includes(q)
          ),
    [weddingFunctions, q]
  );

  const filteredTrending = useMemo(
    () =>
      !q
        ? trendingEvents
        : trendingEvents.filter(
            (e) =>
              e.title?.toLowerCase().includes(q) ||
              e.category?.toLowerCase().includes(q) ||
              e.location?.toLowerCase().includes(q)
          ),
    [trendingEvents, q]
  );

  const filteredCollections = useMemo(
    () =>
      !q
        ? collections
        : collections.filter(
            (c) => c.title?.toLowerCase().includes(q) || c.subtitle?.toLowerCase().includes(q)
          ),
    [collections, q]
  );

  const filteredVendors = useMemo(
    () =>
      !q
        ? vendors
        : vendors.filter(
            (v) =>
              v.businessName?.toLowerCase().includes(q) ||
              v.vendorType?.toLowerCase().includes(q) ||
              v.city?.toLowerCase().includes(q) ||
              v.description?.toLowerCase().includes(q)
          ),
    [vendors, q]
  );

  const tabs = [
    { key: 'all', label: 'All Discovery' },
    { key: 'categories', label: 'Categories' },
    { key: 'functions', label: 'Wedding Functions' },
    { key: 'collections', label: 'Collections' },
    { key: 'vendors', label: 'Verified Vendors' },
  ];

  const handleTabChange = (key) => {
    const next = new URLSearchParams(searchParams);
    if (key === 'all') next.delete('tab');
    else next.set('tab', key);
    setSearchParams(next);
  };

  return (
    <div className="bg-[#F8F5EF] min-h-screen pb-24 sm:pb-16">
      <EventStories stories={stories} />

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-12 pb-6 sm:pb-8 border-b border-[#EAE2D5]">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 sm:gap-6">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#77716A]">
              <MapPin className="w-3.5 h-3.5 text-[#C9A66B]" />
              <span>Showing curated discovery in {selectedCity || 'Orai'}</span>
            </p>
            <h1 className="mt-1.5 font-serif text-3xl sm:text-5xl font-medium text-[#171717]">
              Explore Ceremonies, Categories &amp; Partners
            </h1>
          </div>
          <div className="w-full md:w-96">
            <SearchBar
              placeholder="Filter ceremonies, vendors, collections..."
              onSearch={(val) => setQuery(val)}
            />
          </div>
        </div>

        <div className="mt-5 flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => handleTabChange(tab.key)}
              className={`px-3.5 py-2 rounded-full text-xs font-medium shrink-0 transition-colors cursor-pointer ${
                activeTab === tab.key
                  ? 'bg-[#171717] text-[#FFFFFF]'
                  : 'bg-[#FFFFFF] text-[#77716A] border border-[#EAE2D5] hover:border-[#C9A66B] hover:text-[#171717]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </section>

      {loading ? (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-56 rounded-xl bg-[#EAE2D5]/50 animate-pulse" />
          ))}
        </div>
      ) : (
        <>
          {/* 12 Wedding Functions Discovery */}
          {(activeTab === 'all' || activeTab === 'functions') && filteredFunctions.length > 0 && (
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 border-b border-[#EAE2D5]">
              <SectionHeading
                kicker="12 Sacred Ceremonies"
                title="Discover by Wedding Function"
                subtitle="Find verified decorators, caterers, photographers, lighting teams, and hospitality groups specialized for every ritual."
              />
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                {filteredFunctions.map((fn) => (
                  <Link
                    key={fn.slug || fn.id || fn._id}
                    to={`/vendors?functionSlug=${encodeURIComponent(fn.slug)}`}
                    className="group p-4 rounded-xl bg-[#FFFFFF] border border-[#EAE2D5] hover:border-[#C9A66B] transition-all flex flex-col justify-between gap-2"
                  >
                    <div>
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#C9A66B]">
                        <Sparkles className="w-3 h-3" /> Function
                      </span>
                      <h3 className="font-serif text-base sm:text-lg text-[#171717] mt-1 group-hover:text-[#C9A66B] transition-colors">
                        {fn.name}
                      </h3>
                      {fn.description && (
                        <p className="text-xs text-[#77716A] line-clamp-2 mt-1">{fn.description}</p>
                      )}
                    </div>
                    <span className="text-[11px] font-medium text-[#171717] pt-2 border-t border-[#F8F5EF]">
                      Browse Vendors →
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Vendor Categories */}
          {(activeTab === 'all' || activeTab === 'categories') && filteredCategories.length > 0 && (
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 border-b border-[#EAE2D5]">
              <SectionHeading
                kicker="Marketplace Taxonomy"
                title="All Approved Service Categories"
                subtitle="Select any wedding category to browse verified partners and multiple listings."
                actionLabel="Open Vendor Directory"
                actionTo="/vendors"
              />
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
                {filteredCategories.map((cat) => (
                  <CategoryCard
                    key={cat.slug || cat.id || cat._id}
                    title={cat.name}
                    subtitle={cat.description}
                    image={cat.image}
                    to={`/vendors?category=${encodeURIComponent(cat.slug || cat.name)}`}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Inspiration Collections */}
          {(activeTab === 'all' || activeTab === 'collections') && filteredCollections.length > 0 && (
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 border-b border-[#EAE2D5]">
              <SectionHeading
                kicker="Curated Editorial Moodboards"
                title="Event Inspiration Collections"
              />
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
                {filteredCollections.map((col) => (
                  <CategoryCard
                    key={col.slug || col.id || col._id}
                    title={col.title}
                    subtitle={col.subtitle}
                    meta={col.itemCountLabel || col.itemCount}
                    image={col.imageUrl || col.image}
                    to={`/events/${col.categorySlug}`}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Trending Events */}
          {activeTab === 'all' && filteredTrending.length > 0 && (
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 border-b border-[#EAE2D5]">
              <SectionHeading
                kicker="Featured Celebrations"
                title="Trending Event Concepts"
              />
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
                {filteredTrending.map((event) => (
                  <EventCard
                    key={event.slug || event.id || event._id}
                    event={{
                      ...event,
                      id: event.slug || event.id || event._id,
                      image: event.imageUrl || event.image,
                      category: event.categoryLabel || event.category,
                      priceRange: event.priceRangeLabel || event.priceRange,
                    }}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Verified Vendors */}
          {(activeTab === 'all' || activeTab === 'vendors') && (
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
              <SectionHeading
                kicker="Approved Marketplace Partners"
                title="Verified Vendors Ready for Your Dates"
                actionLabel="Full Filter Directory"
                actionTo="/vendors"
              />
              {filteredVendors.length === 0 ? (
                <div className="bg-[#FFFFFF] border border-[#EAE2D5] rounded-2xl p-8 text-center space-y-3">
                  <Search className="w-8 h-8 text-[#C9A66B] mx-auto" />
                  <p className="text-sm text-[#77716A]">
                    No approved vendors matched "{query}" in {selectedCity}.
                  </p>
                  <Button type="button" onClick={() => setQuery('')} variant="outline" size="sm">
                    Clear Search
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6 items-stretch">
                  {filteredVendors.map((vendor) => (
                    <VendorCard key={vendor.slug || vendor.id || vendor._id} vendor={vendor} />
                  ))}
                </div>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
}
