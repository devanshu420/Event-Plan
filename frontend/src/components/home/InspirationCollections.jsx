import { INSPIRATION_COLLECTIONS } from '../../data/events';
import SectionHeading from '../common/SectionHeading';
import CategoryCard from '../common/CategoryCard';

export default function InspirationCollections() {
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 border-t border-[#E9E2D8] reveal-section">
      <SectionHeading
        kicker="Curated Moodboards"
        title="Event Inspiration Collections"
        subtitle="Editorial themes curated by our Indore design desk to help families and hosts articulate their vision effortlessly."
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
        {INSPIRATION_COLLECTIONS.map((col) => (
          <CategoryCard
            key={col.id}
            title={col.title}
            subtitle={col.subtitle}
            meta={col.itemCount}
            image={col.image}
            to={`/events/${col.categorySlug}`}
          />
        ))}
      </div>
    </section>
  );
}
