import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search,
  MapPin,
  SlidersHorizontal,
  Sparkles,
  Star,
  Building2,
  X,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { catalogService } from '../services/catalogService';
import VendorCard from '../components/common/VendorCard';
import ImageCard from '../components/common/ImageCard';
import Button from '../components/common/Button';

export default function VendorsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [categoryTree, setCategoryTree] = useState([]);
  const [weddingFunctions, setWeddingFunctions] = useState([]);
  const [locations, setLocations] = useState([]);

  const [vendors, setVendors] = useState([]);
  const [listings, setListings] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 12, total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showFiltersMobile, setShowFiltersMobile] = useState(false);

  const [q, setQ] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [subcategory, setSubcategory] = useState(searchParams.get('subcategory') || '');
  const [functionSlug, setFunctionSlug] = useState(searchParams.get('functionSlug') || '');
  const [city, setCity] = useState(searchParams.get('city') || '');
  const [minPrice, setMinPrice] = useState(searchParams.get('minPrice') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');
  const [minRating, setMinRating] = useState(searchParams.get('minRating') || '');
  const [sort, setSort] = useState(searchParams.get('sort') || 'featured');
  const [page, setPage] = useState(Number(searchParams.get('page') || 1));

  // Sync state if URL search params change externally (e.g., navigation links)
  useEffect(() => {
    setQ(searchParams.get('q') || '');
    setCategory(searchParams.get('category') || '');
    setSubcategory(searchParams.get('subcategory') || '');
    setFunctionSlug(searchParams.get('functionSlug') || '');
    setCity(searchParams.get('city') || '');
    setMinPrice(searchParams.get('minPrice') || '');
    setMaxPrice(searchParams.get('maxPrice') || '');
    setMinRating(searchParams.get('minRating') || '');
    setSort(searchParams.get('sort') || 'featured');
    setPage(Number(searchParams.get('page') || 1));
  }, [searchParams]);

  // Load filter taxonomy metadata from MongoDB
  useEffect(() => {
    let active = true;
    Promise.all([
      catalogService.getVendorCategories({ includeSubcategories: 'true' }).catch(() => ({ tree: [], categories: [] })),
      catalogService.getWeddingFunctions().catch(() => ({ weddingFunctions: [] })),
      catalogService.getLocations().catch(() => ({ locations: [] })),
    ]).then(([catRes, fnRes, locRes]) => {
      if (!active) return;
      setCategoryTree(catRes?.tree || catRes?.categories || []);
      setWeddingFunctions(fnRes?.weddingFunctions || []);
      setLocations(locRes?.locations || []);
    });
    return () => {
      active = false;
    };
  }, []);

  const selectedParentCategory = useMemo(() => {
    if (!category) return null;
    const lowered = category.toLowerCase();
    return (
      categoryTree.find(
        (c) =>
          c.slug?.toLowerCase() === lowered ||
          c.name?.toLowerCase() === lowered ||
          c.id === category ||
          c._id === category
      ) || null
    );
  }, [category, categoryTree]);

  const subcategories = selectedParentCategory?.subcategories || [];

  const updateUrlParams = (overrides = {}) => {
    const next = {
      q,
      category,
      subcategory,
      functionSlug,
      city,
      minPrice,
      maxPrice,
      minRating,
      sort,
      page: 1,
      ...overrides,
    };
    const params = new URLSearchParams();
    Object.entries(next).forEach(([k, v]) => {
      if (v !== '' && v !== null && v !== undefined && !(k === 'page' && Number(v) === 1) && !(k === 'sort' && v === 'featured')) {
        params.set(k, String(v));
      }
    });
    setSearchParams(params);
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    const queryParams = {
      page,
      limit: 12,
      sort,
      ...(q ? { q } : {}),
      ...(category ? { category } : {}),
      ...(subcategory ? { subcategory } : {}),
      ...(functionSlug ? { functionSlug } : {}),
      ...(city ? { city } : {}),
      ...(minPrice ? { minPrice } : {}),
      ...(maxPrice ? { maxPrice } : {}),
      ...(minRating ? { minRating } : {}),
    };

    const listingParams = {
      limit: 6,
      ...(q ? { q } : {}),
      ...(category ? { category } : {}),
      ...(city ? { city } : {}),
      ...(minPrice ? { minPrice } : {}),
      ...(maxPrice ? { maxPrice } : {}),
    };

    Promise.all([
      catalogService.getPublicVendors(queryParams),
      catalogService.getPublicVendorListings(listingParams).catch(() => ({ listings: [] })),
    ])
      .then(([vendorRes, listingRes]) => {
        if (!active) return;
        setVendors(vendorRes?.vendors || []);
        setPagination(vendorRes?.pagination || { page: 1, limit: 12, total: 0, pages: 1 });
        setListings(listingRes?.listings || []);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || 'Unable to load verified vendors right now.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [q, category, subcategory, functionSlug, city, minPrice, maxPrice, minRating, sort, page]);

  const handleClearFilters = () => {
    setQ('');
    setCategory('');
    setSubcategory('');
    setFunctionSlug('');
    setCity('');
    setMinPrice('');
    setMaxPrice('');
    setMinRating('');
    setSort('featured');
    setPage(1);
    setSearchParams(new URLSearchParams());
  };

  const activeFilterCount = [category, subcategory, functionSlug, city, minPrice, maxPrice, minRating].filter(Boolean).length;

  return (
    <div className="min-h-screen bg-[#F8F5EF] pb-24 sm:pb-16">
      {/* Header Banner */}
      <section className="bg-[#FFFFFF] border-b border-[#EAE2D5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C9A66B] mb-1">
                Verified Wedding Marketplace
              </p>
              <h1 className="font-serif text-2xl sm:text-4xl font-medium text-[#171717]">
                {selectedParentCategory ? selectedParentCategory.name : 'Discover Verified Wedding Vendors'}
              </h1>
              <p className="text-xs sm:text-sm text-[#77716A] mt-1 max-w-2xl">
                Browse admin-approved venues, caterers, decorators, lighting teams, photographers, and hospitality partners across Orai, Konch, Jalaun, and Ait.
              </p>
            </div>
            <Button to="/become-vendor" variant="outline" size="sm" className="self-start md:self-auto">
              Register Your Business
            </Button>
          </div>

          {/* Search + Location Quick Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateUrlParams({ q, page: 1 });
            }}
            className="mt-5 flex flex-col sm:flex-row gap-2.5"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#77716A] absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search venues, caterers, decorators, photographers..."
                className="w-full min-h-[44px] pl-10 pr-4 rounded-xl border border-[#EAE2D5] bg-[#F8F5EF] text-sm text-[#171717] placeholder:text-[#77716A] focus:outline-none focus:border-[#C9A66B]"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowFiltersMobile((prev) => !prev)}
                className="lg:hidden min-h-[44px] px-4 rounded-xl border border-[#EAE2D5] bg-[#FFFFFF] text-xs font-semibold text-[#171717] inline-flex items-center gap-2 cursor-pointer"
              >
                <SlidersHorizontal className="w-4 h-4 text-[#C9A66B]" />
                <span>Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
              </button>

              <Button type="submit" variant="primary" size="md" className="min-h-[44px]">
                Search
              </Button>
            </div>
          </form>

          {/* Quick Location Pills */}
          {locations.length > 0 && (
            <div className="mt-4 flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
              <span className="text-[11px] font-medium text-[#77716A] shrink-0 inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-[#C9A66B]" /> Location:
              </span>
              <button
                type="button"
                onClick={() => updateUrlParams({ city: '' })}
                className={`px-3 py-1.5 rounded-full text-xs font-medium shrink-0 transition-colors cursor-pointer ${
                  !city ? 'bg-[#171717] text-[#FFFFFF]' : 'bg-[#F8F5EF] text-[#171717] border border-[#EAE2D5] hover:border-[#C9A66B]'
                }`}
              >
                All Areas
              </button>
              {locations.map((loc) => (
                <button
                  key={loc.id || loc._id || loc.slug}
                  type="button"
                  onClick={() => updateUrlParams({ city: city === loc.name ? '' : loc.name })}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium shrink-0 transition-colors cursor-pointer ${
                    city.toLowerCase() === loc.name?.toLowerCase()
                      ? 'bg-[#171717] text-[#FFFFFF]'
                      : 'bg-[#F8F5EF] text-[#171717] border border-[#EAE2D5] hover:border-[#C9A66B]'
                  }`}
                >
                  {loc.name}
                </button>
              ))}
            </div>
          )}

          {/* Wedding Function Pills */}
          {weddingFunctions.length > 0 && (
            <div className="mt-3 flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
              <span className="text-[11px] font-medium text-[#77716A] shrink-0 inline-flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-[#C9A66B]" /> Ceremony:
              </span>
              <button
                type="button"
                onClick={() => updateUrlParams({ functionSlug: '' })}
                className={`px-3 py-1.5 rounded-full text-xs font-medium shrink-0 transition-colors cursor-pointer ${
                  !functionSlug ? 'bg-[#C9A66B] text-[#171717]' : 'bg-[#FFFFFF] text-[#77716A] border border-[#EAE2D5] hover:border-[#C9A66B]'
                }`}
              >
                All Functions
              </button>
              {weddingFunctions.map((fn) => (
                <button
                  key={fn.id || fn._id || fn.slug}
                  type="button"
                  onClick={() => updateUrlParams({ functionSlug: functionSlug === fn.slug ? '' : fn.slug })}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium shrink-0 transition-colors cursor-pointer ${
                    functionSlug === fn.slug
                      ? 'bg-[#C9A66B] text-[#171717]'
                      : 'bg-[#FFFFFF] text-[#77716A] border border-[#EAE2D5] hover:border-[#C9A66B]'
                  }`}
                >
                  {fn.name}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
          {/* Sidebar Filters */}
          <aside className={`lg:col-span-3 ${showFiltersMobile ? 'block' : 'hidden lg:block'}`}>
            <div className="bg-[#FFFFFF] border border-[#EAE2D5] rounded-2xl p-4 sm:p-5 space-y-5 sticky top-20">
              <div className="flex items-center justify-between border-b border-[#EAE2D5] pb-3">
                <h2 className="text-sm font-semibold text-[#171717] inline-flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-[#C9A66B]" />
                  Refine Vendors
                </h2>
                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={handleClearFilters}
                    className="text-xs font-medium text-[#C9A66B] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" /> Reset
                  </button>
                )}
              </div>

              {/* Category */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-[#171717]">Vendor Category</label>
                <select
                  value={selectedParentCategory?.slug || category}
                  onChange={(e) => {
                    const val = e.target.value;
                    updateUrlParams({ category: val, subcategory: '' });
                  }}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#EAE2D5] bg-[#F8F5EF] text-xs text-[#171717] focus:outline-none focus:border-[#C9A66B]"
                >
                  <option value="">All 14 Vendor Categories</option>
                  {categoryTree.map((cat) => (
                    <option key={cat.id || cat._id || cat.slug} value={cat.slug}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Subcategory */}
              {subcategories.length > 0 && (
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-[#171717]">Specialization</label>
                  <select
                    value={subcategory}
                    onChange={(e) => updateUrlParams({ subcategory: e.target.value })}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-[#EAE2D5] bg-[#F8F5EF] text-xs text-[#171717] focus:outline-none focus:border-[#C9A66B]"
                  >
                    <option value="">All {selectedParentCategory?.name}</option>
                    {subcategories.map((sub) => (
                      <option key={sub.id || sub._id || sub.slug} value={sub.slug}>
                        {sub.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Price Range */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-[#171717]">Starting Budget (INR)</label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min="0"
                    placeholder="Min ₹"
                    value={minPrice}
                    onChange={(e) => updateUrlParams({ minPrice: e.target.value })}
                    className="w-full min-h-[40px] px-2.5 rounded-xl border border-[#EAE2D5] bg-[#F8F5EF] text-xs text-[#171717]"
                  />
                  <input
                    type="number"
                    min="0"
                    placeholder="Max ₹"
                    value={maxPrice}
                    onChange={(e) => updateUrlParams({ maxPrice: e.target.value })}
                    className="w-full min-h-[40px] px-2.5 rounded-xl border border-[#EAE2D5] bg-[#F8F5EF] text-xs text-[#171717]"
                  />
                </div>
              </div>

              {/* Minimum Rating */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-[#171717]">Minimum Verified Rating</label>
                <div className="grid grid-cols-4 gap-1.5">
                  {['', '3', '4', '4.5'].map((val) => (
                    <button
                      key={val || 'any'}
                      type="button"
                      onClick={() => updateUrlParams({ minRating: val })}
                      className={`py-2 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-0.5 cursor-pointer border ${
                        minRating === val
                          ? 'bg-[#171717] text-[#FFFFFF] border-[#171717]'
                          : 'bg-[#F8F5EF] text-[#171717] border-[#EAE2D5] hover:border-[#C9A66B]'
                      }`}
                    >
                      {val ? (
                        <>
                          <span>{val}+</span>
                          <Star className="w-3 h-3 fill-[#C9A66B] text-[#C9A66B]" />
                        </>
                      ) : (
                        'Any'
                      )}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </aside>

          {/* Results Column */}
          <main className="lg:col-span-9 space-y-8">
            {/* Result Count + Sort */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs sm:text-sm text-[#77716A]">
                {loading
                  ? 'Searching approved marketplace partners...'
                  : `Showing ${vendors.length} of ${pagination.total} verified vendor${pagination.total === 1 ? '' : 's'}`}
              </p>

              <div className="flex items-center gap-2">
                <label htmlFor="vendor-sort" className="text-xs text-[#77716A]">
                  Sort by:
                </label>
                <select
                  id="vendor-sort"
                  value={sort}
                  onChange={(e) => updateUrlParams({ sort: e.target.value })}
                  className="min-h-[38px] px-3 rounded-xl border border-[#EAE2D5] bg-[#FFFFFF] text-xs font-medium text-[#171717] focus:outline-none focus:border-[#C9A66B]"
                >
                  <option value="featured">Featured First</option>
                  <option value="rating_desc">Highest Rated</option>
                  <option value="trending">Most Popular</option>
                  <option value="newest">Recently Approved</option>
                  <option value="price_asc">Starting Price: Low to High</option>
                  <option value="price_desc">Starting Price: High to Low</option>
                </select>
              </div>
            </div>

            {error && (
              <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
                {error}
              </div>
            )}

            {/* Vendors Grid */}
            {loading ? (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-5">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="h-64 rounded-xl bg-[#EAE2D5]/50 animate-pulse" />
                ))}
              </div>
            ) : vendors.length === 0 ? (
              <div className="bg-[#FFFFFF] border border-[#EAE2D5] rounded-2xl p-8 sm:p-12 text-center space-y-3">
                <Building2 className="w-10 h-10 text-[#C9A66B] mx-auto" />
                <h3 className="font-serif text-xl text-[#171717]">No Matching Vendors Found</h3>
                <p className="text-xs sm:text-sm text-[#77716A] max-w-md mx-auto">
                  Only admin-approved vendors matching your selected criteria appear here. Try clearing a filter or broadening your search city.
                </p>
                <div className="pt-2">
                  <Button type="button" onClick={handleClearFilters} variant="outline" size="sm">
                    Reset All Filters
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-5 items-stretch">
                  {vendors.map((vendor) => (
                    <VendorCard key={vendor.slug || vendor.id || vendor._id} vendor={vendor} />
                  ))}
                </div>

                {/* Pagination */}
                {pagination.pages > 1 && (
                  <div className="flex items-center justify-center gap-3 pt-4">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => updateUrlParams({ page: page - 1 })}
                      className="min-h-[40px] px-3.5 rounded-xl border border-[#EAE2D5] bg-[#FFFFFF] text-xs font-medium text-[#171717] disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" /> Prev
                    </button>
                    <span className="text-xs text-[#77716A]">
                      Page <strong className="text-[#171717]">{pagination.page}</strong> of {pagination.pages}
                    </span>
                    <button
                      type="button"
                      disabled={page >= pagination.pages}
                      onClick={() => updateUrlParams({ page: page + 1 })}
                      className="min-h-[40px] px-3.5 rounded-xl border border-[#EAE2D5] bg-[#FFFFFF] text-xs font-medium text-[#171717] disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer"
                    >
                      Next <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </>
            )}

            {/* Approved Individual Venue / Service Listings */}
            {!loading && listings.length > 0 && (
              <section className="pt-6 border-t border-[#EAE2D5] space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#C9A66B]">
                      Verified Venues & Service Listings
                    </p>
                    <h2 className="font-serif text-lg sm:text-2xl text-[#171717]">
                      Featured Properties & Packages
                    </h2>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-5">
                  {listings.map((item) => {
                    const vendorSlug = item.vendorId?.slug || item.vendorId?.id || item.vendorId?._id;
                    return (
                      <Link
                        key={item.id || item._id}
                        to={vendorSlug ? `/vendor/${vendorSlug}` : '/vendors'}
                        className="group bg-[#FFFFFF] border border-[#EAE2D5] rounded-xl overflow-hidden hover:border-[#C9A66B] transition-all flex flex-col"
                      >
                        <ImageCard
                          src={item.coverImage || item.gallery?.[0]?.url || item.vendorId?.profileImage}
                          alt={item.title}
                          fallbackTitle={item.title}
                          optimizeWidth={560}
                          className="aspect-[4/3]"
                          imgClassName="group-hover:scale-[1.03]"
                        />
                        <div className="p-3 sm:p-4 flex-1 flex flex-col justify-between gap-2">
                          <div>
                            <p className="text-[10px] sm:text-xs text-[#C9A66B] font-medium truncate">
                              {item.categoryId?.name || item.listingType} · {item.city || item.vendorId?.city || 'Orai'}
                            </p>
                            <h3 className="font-serif text-sm sm:text-base font-medium text-[#171717] line-clamp-1 mt-0.5">
                              {item.title}
                            </h3>
                            {item.vendorId?.businessName && (
                              <p className="text-[11px] text-[#77716A] truncate">By {item.vendorId.businessName}</p>
                            )}
                          </div>
                          <div className="pt-2 border-t border-[#F8F5EF] flex items-center justify-between text-xs">
                            <span className="font-semibold text-[#171717]">
                              {item.pricing?.startingPrice
                                ? `₹${Number(item.pricing.startingPrice).toLocaleString('en-IN')}`
                                : item.pricing?.perPlatePrice
                                  ? `₹${Number(item.pricing.perPlatePrice).toLocaleString('en-IN')}/plate`
                                  : 'Custom Quote'}
                            </span>
                            <span className="inline-flex items-center gap-1 text-[#C9A66B] font-medium">
                              View <ArrowRight className="w-3 h-3" />
                            </span>
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </section>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
