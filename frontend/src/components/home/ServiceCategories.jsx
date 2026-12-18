import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { SERVICE_CATEGORIES } from '../../data/services';
import SectionHeading from '../common/SectionHeading';
import CategoryCard from '../common/CategoryCard';

export default function ServiceCategories() {
  return (
    <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-8 sm:py-16 border-t border-[#EAE2D5] reveal-section">
      <SectionHeading
        kicker="Single-Point Coordination"
        title="Explore Services"
        subtitle="From heritage Orai lawns to floral architecture, catering, and full execution — coordinated by one dedicated Utsava team."
        actionLabel="View All Services"
        actionTo="/explore?tab=services"
      />

      {/* Mobile: 2 columns, 4 items initially. Desktop: 4 columns, all items */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
        {SERVICE_CATEGORIES.map((service, idx) => (
          <CategoryCard
            key={service.slug}
            title={service.name}
            subtitle={service.shortDesc}
            image={service.image}
            to={`/services/${service.slug}`}
            className={idx >= 4 ? 'hidden md:block' : ''}
          />
        ))}
      </div>

      <div className="mt-5 sm:hidden">
        <Link
          to="/explore?tab=services"
          className="w-full min-h-[44px] rounded-xl border border-[#EAE2D5] bg-[#FFFFFF] text-xs font-semibold text-[#171717] inline-flex items-center justify-center gap-2 hover:border-[#C9A66B] transition-colors"
        >
          <span>View All Services</span>
          <ArrowRight className="w-4 h-4 text-[#C9A66B]" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
