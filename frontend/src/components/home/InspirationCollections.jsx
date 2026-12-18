import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { INSPIRATION_COLLECTIONS } from '../../data/events';
import SectionHeading from '../common/SectionHeading';
import CategoryCard from '../common/CategoryCard';

export default function InspirationCollections() {
  return (
    <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-8 sm:py-16 border-t border-[#EAE2D5] reveal-section">
      <SectionHeading
        kicker="Curated Moodboards"
        title="Event Inspiration Collections"
        subtitle="Editorial themes curated by our Orai design desk to help families and hosts articulate their vision effortlessly."
        actionLabel="View All Collections"
        actionTo="/explore?tab=collections"
      />

      {/* Mobile: 2 columns, 4 items initially. Desktop: 3 columns, all items */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
        {INSPIRATION_COLLECTIONS.map((col, idx) => (
          <CategoryCard
            key={col.id}
            title={col.title}
            subtitle={col.subtitle}
            meta={col.itemCount}
            image={col.image}
            to={`/events/${col.categorySlug}`}
            className={idx >= 4 ? 'hidden md:block' : ''}
          />
        ))}
      </div>

      <div className="mt-5 sm:hidden">
        <Link
          to="/explore?tab=collections"
          className="w-full min-h-[44px] rounded-xl border border-[#EAE2D5] bg-[#FFFFFF] text-xs font-semibold text-[#171717] inline-flex items-center justify-center gap-2 hover:border-[#C9A66B] transition-colors"
        >
          <span>View All Collections</span>
          <ArrowRight className="w-4 h-4 text-[#C9A66B]" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
