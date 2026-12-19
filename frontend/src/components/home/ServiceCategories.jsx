import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import SectionHeading from '../common/SectionHeading';
import CategoryCard from '../common/CategoryCard';

export default function ServiceCategories({ categories = [], sectionConfig = null }) {
  if (!categories || categories.length === 0) return null;

  const maxMobile = sectionConfig?.maxMobileItems || 4;
  const maxDesktop = sectionConfig?.maxDesktopItems || 8;

  return (
    <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-8 sm:py-16 border-t border-[#EAE2D5] reveal-section">
      <SectionHeading
        kicker={sectionConfig?.kicker || '14 Verified Categories'}
        title={sectionConfig?.title || 'Explore Vendor Categories'}
        subtitle={
          sectionConfig?.subtitle ||
          'Discover approved venues, caterers, decorators, lighting teams, photographers, and wedding planners across Orai and Jalaun.'
        }
        actionLabel={sectionConfig?.actionLabel || 'View All Categories'}
        actionTo="/vendors"
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
        {categories.slice(0, maxDesktop).map((cat, idx) => (
          <CategoryCard
            key={cat.slug || cat.id || cat._id}
            title={cat.name}
            subtitle={cat.description}
            image={cat.image}
            to={`/vendors?category=${encodeURIComponent(cat.slug || cat.name)}`}
            className={idx >= maxMobile ? 'hidden md:block' : ''}
          />
        ))}
      </div>

      <div className="mt-5 sm:hidden">
        <Link
          to="/vendors"
          className="w-full min-h-[44px] rounded-xl border border-[#EAE2D5] bg-[#FFFFFF] text-xs font-semibold text-[#171717] inline-flex items-center justify-center gap-2 hover:border-[#C9A66B] transition-colors"
        >
          <span>View All Categories &amp; Vendors</span>
          <ArrowRight className="w-4 h-4 text-[#C9A66B]" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
