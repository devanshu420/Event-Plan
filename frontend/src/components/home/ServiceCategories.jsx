import { SERVICE_CATEGORIES } from '../../data/services';
import SectionHeading from '../common/SectionHeading';
import CategoryCard from '../common/CategoryCard';

export default function ServiceCategories() {
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 border-t border-[#E9E2D8] reveal-section">
      <SectionHeading
        kicker="Single-Point Coordination"
        title="Explore Services"
        subtitle="From heritage Indore lawns to floral architecture, catering, and full execution — coordinated by one dedicated Utsava team."
        actionLabel="Browse Directory"
        actionTo="/explore?tab=services"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {SERVICE_CATEGORIES.map((service) => (
          <CategoryCard
            key={service.slug}
            title={service.name}
            subtitle={service.shortDesc}
            image={service.image}
            to={`/services/${service.slug}`}
          />
        ))}
      </div>
    </section>
  );
}
