import { DEMO_VENDORS } from '../../data/vendors';
import SectionHeading from '../common/SectionHeading';
import VendorCard from '../common/VendorCard';

export default function PopularNearYou() {
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 border-t border-[#E9E2D8] reveal-section">
      <SectionHeading
        kicker="Indore Local Discovery · Demo Showcase"
        title="Popular Near Indore"
        subtitle="Preview representative venues and service partners across Vijay Nagar, Bypass Road, Palasia, and Super Corridor. Our event team confirms live availability and pricing directly for your date."
        actionLabel="View All Partners"
        actionTo="/explore?tab=vendors"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {DEMO_VENDORS.map((vendor) => (
          <VendorCard key={vendor.slug} vendor={vendor} />
        ))}
      </div>
    </section>
  );
}
