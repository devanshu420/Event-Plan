import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import SectionHeading from '../common/SectionHeading';
import EventCard from '../common/EventCard';

const FILTER_TABS = [
  'All',
  'Weddings',
  'Birthdays',
  'Engagements',
  'Anniversaries',
  'Corporate Events',
];

export default function TrendingEvents({ items = [], sectionConfig = null }) {
  const [activeFilter, setActiveFilter] = useState('All');

  if (!items || items.length === 0) return null;

  const normalized = items.map((ev) => ({
    id: ev.slug || ev.id || ev._id,
    title: ev.title,
    category: ev.category || 'Weddings',
    categorySlug: ev.categorySlug || 'weddings',
    description: ev.subtitle || ev.description || '',
    location: ev.location || 'Orai, Jalaun, Uttar Pradesh',
    image: ev.imageUrl || ev.image,
    guestRange: ev.guestRange || '',
  }));

  const filtered =
    activeFilter === 'All'
      ? normalized
      : normalized.filter((item) => item.category === activeFilter);

  const maxMobile = sectionConfig?.maxMobileItems || 4;
  const maxDesktop = sectionConfig?.maxDesktopItems || 8;

  return (
    <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-8 sm:py-14 reveal-section">
      <SectionHeading
        kicker={sectionConfig?.kicker || 'Visual Discovery Feed'}
        title={sectionConfig?.title || 'Trending Event Inspiration'}
        subtitle={
          sectionConfig?.subtitle ||
          'Save looks that resonate with your celebration style — our Orai planners turn saved ideas into customised proposals.'
        }
        actionLabel={sectionConfig?.actionLabel || 'View All Events'}
        actionTo={sectionConfig?.actionTo || '/explore?tab=events'}
      />

      <div
        role="tablist"
        aria-label="Filter inspiration by event category"
        className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2 mb-5 sm:mb-6"
      >
        {FILTER_TABS.map((tab) => {
          const active = activeFilter === tab;
          return (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveFilter(tab)}
              className={`min-h-[38px] sm:min-h-[40px] px-3.5 sm:px-4 text-xs font-medium rounded-full border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-[#171717] text-[#FFFFFF] border-[#171717]'
                  : 'bg-[#FFFFFF] text-[#77716A] border-[#EAE2D5] hover:text-[#171717] hover:border-[#C9A66B]'
              }`}
            >
              {tab}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6 items-stretch">
        {filtered.slice(0, maxDesktop).map((event, idx) => (
          <EventCard
            key={event.id}
            event={event}
            className={idx >= maxMobile ? 'hidden md:flex' : ''}
          />
        ))}
      </div>

      <div className="mt-5 sm:hidden">
        <Link
          to={sectionConfig?.actionTo || '/explore?tab=events'}
          className="w-full min-h-[44px] rounded-xl border border-[#EAE2D5] bg-[#FFFFFF] text-xs font-semibold text-[#171717] inline-flex items-center justify-center gap-2 hover:border-[#C9A66B] transition-colors"
        >
          <span>{sectionConfig?.actionLabel || 'View All Events'}</span>
          <ArrowRight className="w-4 h-4 text-[#C9A66B]" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
