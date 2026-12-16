import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, X, ArrowRight } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { TRENDING_EVENTS, EVENT_STORIES } from '../../data/events';
import { SERVICE_CATEGORIES } from '../../data/services';
import { DEMO_VENDORS } from '../../data/vendors';

export default function SearchOverlay() {
  const { searchOpen, setSearchOpen } = useApp();
  const [query, setQuery] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    if (!searchOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const timer = setTimeout(() => inputRef.current?.focus(), 60);

    const handleKey = (e) => {
      if (e.key === 'Escape') setSearchOpen(false);
    };
    window.addEventListener('keydown', handleKey);

    return () => {
      document.body.style.overflow = prevOverflow;
      clearTimeout(timer);
      window.removeEventListener('keydown', handleKey);
    };
  }, [searchOpen, setSearchOpen]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return {
        events: TRENDING_EVENTS.slice(0, 4),
        services: SERVICE_CATEGORIES.slice(0, 4),
        vendors: DEMO_VENDORS.slice(0, 3),
      };
    }
    return {
      events: TRENDING_EVENTS.filter(
        (e) =>
          e.title.toLowerCase().includes(q) ||
          e.category.toLowerCase().includes(q) ||
          e.description.toLowerCase().includes(q) ||
          e.location.toLowerCase().includes(q)
      ),
      services: SERVICE_CATEGORIES.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.fullTitle.toLowerCase().includes(q) ||
          s.shortDesc.toLowerCase().includes(q)
      ),
      vendors: DEMO_VENDORS.filter(
        (v) =>
          v.businessName.toLowerCase().includes(q) ||
          v.category.toLowerCase().includes(q) ||
          v.location.toLowerCase().includes(q)
      ),
    };
  }, [query]);

  if (!searchOpen) return null;

  const hasResults =
    results.events.length + results.services.length + results.vendors.length > 0;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#171717]/45 backdrop-blur-xs flex items-start justify-center p-4 sm:pt-16"
      role="dialog"
      aria-modal="true"
      aria-label="Search celebrations, services, and Indore venues"
      onClick={() => setSearchOpen(false)}
    >
      <div
        className="w-full max-w-2xl bg-[#FFFFFF] border border-[#E9E2D8] rounded-2xl overflow-hidden max-h-[82vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 sm:px-5 py-3.5 border-b border-[#E9E2D8]">
          <Search className="w-5 h-5 text-[#77716A] shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search weddings, Haldi, Indore venues, catering..."
            className="w-full bg-transparent text-sm sm:text-base text-[#171717] placeholder:text-[#77716A] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            aria-label="Close search"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-md text-[#77716A] hover:text-[#171717] hover:bg-[#F7F3EC] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-4 sm:p-5 space-y-6">
          {!query && (
            <div>
              <p className="text-xs font-medium text-[#77716A] mb-3">
                Browse Categories
              </p>
              <div className="flex flex-wrap gap-2">
                {EVENT_STORIES.map((cat) => (
                  <Link
                    key={cat.id}
                    to={cat.path}
                    onClick={() => setSearchOpen(false)}
                    className="px-3.5 py-2 text-xs font-medium text-[#171717] bg-[#F7F3EC] hover:bg-[#E9E2D8] rounded-md transition-colors whitespace-nowrap"
                  >
                    {cat.label}
                  </Link>
                ))}
              </div>
            </div>
          )}

          {!hasResults ? (
            <div className="py-10 text-center">
              <p className="font-serif text-lg text-[#171717]">
                No matches for "{query}"
              </p>
              <p className="mt-1 text-sm text-[#77716A]">
                Share your requirements directly and our Indore planning team will curate options for you.
              </p>
              <Link
                to="/plan"
                onClick={() => setSearchOpen(false)}
                className="inline-flex items-center gap-1.5 mt-4 text-sm font-medium text-[#171717] border-b border-[#171717] pb-0.5"
              >
                <span>Start Planning</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : (
            <>
              {results.events.length > 0 && (
                <div>
                  <p className="text-xs font-medium text-[#77716A] mb-2.5">
                    Event Inspiration
                  </p>
                  <div className="divide-y divide-[#E9E2D8]">
                    {results.events.map((ev) => (
                      <Link
                        key={ev.id}
                        to={`/events/${ev.categorySlug}`}
                        onClick={() => setSearchOpen(false)}
                        className="flex items-center gap-3.5 py-2.5 hover:bg-[#F7F3EC]/70 -mx-2 px-2 rounded-lg transition-colors"
                      >
                        <img
                          src={ev.image}
                          alt={ev.title}
                          referrerPolicy="no-referrer"
                          className="w-12 h-12 rounded-md object-cover shrink-0 bg-[#E9E2D8]"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-[#171717] truncate">
                            {ev.title}
                          </p>
                          <p className="text-xs text-[#77716A] truncate">
                            {ev.category} · {ev.location}
                          </p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-[#77716A] shrink-0" />
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {results.services.length > 0 && (
                <div>
                  <p className="text-xs font-medium text-[#77716A] mb-2.5">
                    Managed Services
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {results.services.map((srv) => (
                      <Link
                        key={srv.slug}
                        to={`/services/${srv.slug}`}
                        onClick={() => setSearchOpen(false)}
                        className="p-3 rounded-lg border border-[#E9E2D8] hover:border-[#C4A477] transition-colors"
                      >
                        <p className="text-sm font-medium text-[#171717]">
                          {srv.name}
                        </p>
                        <p className="text-xs text-[#77716A] line-clamp-1 mt-0.5">
                          {srv.shortDesc}
                        </p>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {results.vendors.length > 0 && (
                <div>
                  <p className="text-xs font-medium text-[#77716A] mb-2.5">
                    Indore Demo Showcase
                  </p>
                  <div className="divide-y divide-[#E9E2D8]">
                    {results.vendors.map((v) => (
                      <Link
                        key={v.slug}
                        to={`/vendor/${v.slug}`}
                        onClick={() => setSearchOpen(false)}
                        className="flex items-center justify-between gap-3 py-2.5 hover:bg-[#F7F3EC]/70 -mx-2 px-2 rounded-lg transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#171717] truncate">
                            {v.businessName}
                          </p>
                          <p className="text-xs text-[#77716A] truncate">
                            {v.category} · {v.location} · Demo Showcase
                          </p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-[#77716A] shrink-0" />
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
