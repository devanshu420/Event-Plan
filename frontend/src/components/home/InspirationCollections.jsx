import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import SectionHeading from '../common/SectionHeading';
import CategoryCard from '../common/CategoryCard';

export default function InspirationCollections({ collections = [], sectionConfig = null }) {
  if (!collections || collections.length === 0) return null;

  const maxMobile = sectionConfig?.maxMobileItems || 4;
  const maxDesktop = sectionConfig?.maxDesktopItems || 6;

  return (
    <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-8 sm:py-16 border-t border-[#EAE2D5] reveal-section">
      <SectionHeading
        kicker={sectionConfig?.kicker || 'Curated Moodboards'}
        title={sectionConfig?.title || 'Event Inspiration Collections'}
        subtitle={
          sectionConfig?.subtitle ||
          'Editorial themes curated by our Orai design desk to help families and hosts articulate their vision effortlessly.'
        }
        actionLabel={sectionConfig?.actionLabel || 'View All Collections'}
        actionTo={sectionConfig?.actionTo || '/explore?tab=collections'}
      />

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
        {collections.slice(0, maxDesktop).map((col, idx) => (
          <CategoryCard
            key={col.slug || col.id || col._id}
            title={col.title}
            subtitle={col.subtitle}
            meta={col.itemCountLabel || col.itemCount}
            image={col.imageUrl || col.image}
            to={`/events/${col.categorySlug}`}
            className={idx >= maxMobile ? 'hidden md:block' : ''}
          />
        ))}
      </div>

      <div className="mt-5 sm:hidden">
        <Link
          to={sectionConfig?.actionTo || '/explore?tab=collections'}
          className="w-full min-h-[44px] rounded-xl border border-[#EAE2D5] bg-[#FFFFFF] text-xs font-semibold text-[#171717] inline-flex items-center justify-center gap-2 hover:border-[#C9A66B] transition-colors"
        >
          <span>{sectionConfig?.actionLabel || 'View All Collections'}</span>
          <ArrowRight className="w-4 h-4 text-[#C9A66B]" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
