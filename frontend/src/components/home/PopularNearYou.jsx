import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { DEMO_VENDORS } from '../../data/vendors';
import SectionHeading from '../common/SectionHeading';
import VendorCard from '../common/VendorCard';

export default function PopularNearYou() {
  return (
    <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-8 sm:py-16 border-t border-[#EAE2D5] reveal-section">
      <SectionHeading
        kicker="Orai Local Discovery · Demo Showcase"
        title="Popular Near Orai"
        subtitle="Preview representative venues and service partners across Orai, Konch, Jalaun, and Ait. Our event team confirms live availability and pricing directly for your date."
        actionLabel="View All Partners"
        actionTo="/vendors"
      />

      {/* Mobile: 2 columns, 4 items initially. Desktop: 3 columns, all items */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6 items-stretch">
        {DEMO_VENDORS.map((vendor, idx) => (
          <VendorCard
            key={vendor.slug}
            vendor={vendor}
            className={idx >= 4 ? 'hidden md:flex' : ''}
          />
        ))}
      </div>

      <div className="mt-5 sm:hidden">
        <Link
          to="/vendors"
          className="w-full min-h-[44px] rounded-xl border border-[#EAE2D5] bg-[#FFFFFF] text-xs font-semibold text-[#171717] inline-flex items-center justify-center gap-2 hover:border-[#C9A66B] transition-colors"
        >
          <span>View All Partners</span>
          <ArrowRight className="w-4 h-4 text-[#C9A66B]" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
