import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, MapPin, ShieldCheck, Users } from 'lucide-react';
import { catalogService } from '../services/catalogService';
import { getOptimizedImageUrl } from '../utils/imagekit';
import Button from '../components/common/Button';

export default function VendorsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [vendors, setVendors] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  const [q, setQ] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [city, setCity] = useState(searchParams.get('city') || '');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);

  useEffect(() => {
    catalogService
      .getVendorCategories()
      .then((res) => setCategories(res.categories || []))
      .catch(() => {});
  }, []);

  const loadVendors = useCallback(async () => {
    setLoading(true);
    try {
      const res = await catalogService.getPublicVendors({ q, category, city, sort, page, limit: 12 });
      setVendors(res.vendors || []);
      setPagination(res.pagination || { page: 1, totalPages: 1, total: 0 });
    } finally {
      setLoading(false);
    }
  }, [q, category, city, sort, page]);

  useEffect(() => {
    loadVendors();
  }, [loadVendors]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="pb-6 border-b border-[#E9E2D8] flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#77716A]">Approved &amp; Active Service Partners</p>
          <h1 className="mt-1 font-serif text-3xl sm:text-4xl font-medium text-[#171717]">
            Vendor Directory
          </h1>
          <p className="mt-2 text-sm text-[#77716A] max-w-2xl">
            Browse caterers, decorators, tent providers, waiters, venues, photographers, makeup artists, and fleet providers. Only admin-approved active vendors appear here.
          </p>
        </div>
        <Button to="/become-a-vendor" variant="secondary">
          Register Your Business
        </Button>
      </div>

      <search className="my-6 bg-[#FFFFFF] border border-[#E9E2D8] rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#77716A] absolute left-3 top-3.5" aria-hidden="true" />
          <input
            type="search"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Search vendor or service..."
            aria-label="Search vendors"
            className="w-full h-11 pl-9 pr-3 rounded-md border border-[#E9E2D8] text-sm"
          />
        </div>
        <select
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setPage(1);
            setSearchParams(e.target.value ? { category: e.target.value } : {});
          }}
          aria-label="Filter by vendor category"
          className="h-11 px-3 rounded-md border border-[#E9E2D8] text-sm bg-[#FFFFFF]"
        >
          <option value="">All 17 Vendor Categories</option>
          {categories.map((c) => (
            <option key={c.slug} value={c.name}>{c.name}</option>
          ))}
        </select>
        <input
          type="text"
          value={city}
          onChange={(e) => {
            setCity(e.target.value);
            setPage(1);
          }}
          placeholder="City or service area..."
          aria-label="Filter by city"
          className="h-11 px-3 rounded-md border border-[#E9E2D8] text-sm"
        />
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          aria-label="Sort vendors"
          className="h-11 px-3 rounded-md border border-[#E9E2D8] text-sm bg-[#FFFFFF]"
        >
          <option value="newest">Newest Approved</option>
          <option value="price_asc">Starting Price: Low to High</option>
          <option value="price_desc">Starting Price: High to Low</option>
          <option value="experience_desc">Most Experienced</option>
        </select>
      </search>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-72 rounded-xl bg-[#FFFFFF] border border-[#E9E2D8] animate-pulse" />
          ))}
        </div>
      ) : vendors.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#E9E2D8] rounded-xl p-10 text-center">
          <p className="font-serif text-xl text-[#171717]">No approved vendors matched this filter</p>
          <p className="text-xs text-[#77716A] mt-2">Try another category or broaden your city filter.</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {vendors.map((v) => (
              <Link
                key={v.id || v._id}
                to={`/vendor/${v.slug}`}
                className="group bg-[#FFFFFF] border border-[#E9E2D8] rounded-xl overflow-hidden hover:border-[#C4A477] transition-colors flex flex-col"
              >
                <div className="relative aspect-[16/10] bg-[#EAE2D5]">
                  {(v.profileImage || v.portfolio?.[0]?.url) && (
                    <img
                      src={getOptimizedImageUrl(v.profileImage || v.portfolio[0].url, { width: 640 })}
                      alt={v.businessName}
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                      loading="lazy"
                    />
                  )}
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#171717]/85 text-[#FFFFFF] text-[11px] font-medium">
                    {v.vendorType}
                  </span>
                  {v.isDemo && (
                    <span className="absolute top-3 right-3 px-2 py-0.5 rounded bg-[#FFFFFF]/90 text-[10px] font-semibold">
                      Demo Data
                    </span>
                  )}
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-serif text-xl text-[#171717]">{v.businessName}</h2>
                    {v.isVerified && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#2E6F40] shrink-0">
                        <ShieldCheck className="w-3.5 h-3.5" /> Verified
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-[#77716A] flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#C4A477]" />
                    <span>{v.city} · {(v.serviceAreas || []).slice(0, 3).join(', ')}</span>
                  </p>
                  <p className="mt-2.5 text-xs text-[#171717]/80 line-clamp-2 flex-1">{v.description}</p>
                  <div className="mt-4 pt-3 border-t border-[#E9E2D8] flex items-center justify-between text-xs">
                    <span className="text-[#77716A] flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" /> Team {v.teamSize || 1}+ · {v.experienceYears || 0} yrs
                    </span>
                    <span className="font-semibold text-[#171717]">
                      {v.pricing?.displayLabel || 'Custom Quote'}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-3">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="h-9 px-3 rounded-md border border-[#E9E2D8] bg-[#FFFFFF] text-xs disabled:opacity-40 cursor-pointer"
              >
                Previous
              </button>
              <span className="text-xs text-[#77716A]">
                Page {pagination.page} of {pagination.totalPages} ({pagination.total} vendors)
              </span>
              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="h-9 px-3 rounded-md border border-[#E9E2D8] bg-[#FFFFFF] text-xs disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
