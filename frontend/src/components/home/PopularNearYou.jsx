import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import SectionHeading from '../common/SectionHeading';
import VendorCard from '../common/VendorCard';

export default function PopularNearYou({
  vendors = [],
  kicker = 'Orai Local Discovery',
  title = 'Popular Near Orai',
  subtitle = 'Approved venues and service partners serving Orai, Konch, Jalaun, and Ait.',
  actionLabel = 'View All Partners',
  actionTo = '/vendors',
  maxMobile = 4,
  maxDesktop = 6,
}) {
  if (!vendors || vendors.length === 0) return null;

  return (
    <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-8 sm:py-16 border-t border-[#EAE2D5] reveal-section">
      <SectionHeading
        kicker={kicker}
        title={title}
        subtitle={subtitle}
        actionLabel={actionLabel}
        actionTo={actionTo}
      />

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6 items-stretch">
        {vendors.slice(0, maxDesktop).map((vendor, idx) => (
          <VendorCard
            key={vendor.slug || vendor.id || vendor._id}
            vendor={vendor}
            className={idx >= maxMobile ? 'hidden md:flex' : ''}
          />
        ))}
      </div>

      <div className="mt-5 sm:hidden">
        <Link
          to={actionTo}
          className="w-full min-h-[44px] rounded-xl border border-[#EAE2D5] bg-[#FFFFFF] text-xs font-semibold text-[#171717] inline-flex items-center justify-center gap-2 hover:border-[#C9A66B] transition-colors"
        >
          <span>{actionLabel}</span>
          <ArrowRight className="w-4 h-4 text-[#C9A66B]" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
