import { useParams, Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { EVENT_CATEGORY_CONFIG, TRENDING_EVENTS } from '../data/events';
import { SERVICE_CATEGORIES } from '../data/services';
import { DEMO_VENDORS } from '../data/vendors';
import SectionHeading from '../components/common/SectionHeading';
import EventCard from '../components/common/EventCard';
import VendorCard from '../components/common/VendorCard';
import ImageCard from '../components/common/ImageCard';
import Button from '../components/common/Button';
import { getOptimizedImageUrl } from '../utils/imagekit';

export default function CategoryPage() {
  const { categorySlug } = useParams();
  const config = EVENT_CATEGORY_CONFIG[categorySlug] || EVENT_CATEGORY_CONFIG.weddings;

  const relatedInspiration = TRENDING_EVENTS.filter(
    (item) => item.categorySlug === config.slug
  );
  const inspirationToShow =
    relatedInspiration.length > 0 ? relatedInspiration : TRENDING_EVENTS.slice(0, 4);

  const relatedServices = SERVICE_CATEGORIES.filter((srv) =>
    config.featuredServices.some(
      (name) => srv.name.toLowerCase().includes(name.toLowerCase()) || name.toLowerCase().includes(srv.name.toLowerCase())
    )
  );

  return (
    <div>
      {/* Editorial Category Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-12">
        <div className="relative rounded-2xl overflow-hidden bg-[#171717] min-h-[380px] sm:min-h-[460px] flex items-end">
          <img
            src={getOptimizedImageUrl(config.heroImage, { width: 1400 })}
            alt={config.name}
            loading="eager"
            fetchPriority="high"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#171717]/90 via-[#171717]/40 to-transparent" />
          <div className="relative z-10 p-6 sm:p-10 lg:p-12 max-w-2xl">
            <p className="text-xs font-medium text-[#C4A477] mb-2.5">
              Orai Managed Planning · {config.name}
            </p>
            <h1 className="font-serif text-3xl sm:text-5xl font-medium text-[#FFFFFF] leading-tight">
              {config.headline}
            </h1>
            <p className="mt-3.5 text-sm sm:text-base text-[#FFFFFF]/85 leading-relaxed">
              {config.subtitle}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button
                to={`/plan?type=${encodeURIComponent(config.eventTypeValue)}`}
                variant="light"
                size="lg"
              >
                <span>{config.ctaLabel}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Button>
              <Button to="/explore" variant="lightOutline" size="lg">
                Browse All Events
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Sub-functions / Formats */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 border-t border-[#E9E2D8]">
        <SectionHeading
          kicker="Celebration Moments"
          title={config.subFunctionsTitle}
          subtitle="Every function is styled with cohesive design direction and coordinated by your dedicated Utsava lead."
        />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
          {config.subFunctions.map((fn) => (
            <div
              key={fn.title}
              className="bg-[#FFFFFF] border border-[#EAE2D5] rounded-xl overflow-hidden flex flex-col"
            >
              <ImageCard
                src={fn.image}
                alt={fn.title}
                fallbackTitle={fn.title}
                optimizeWidth={600}
                className="aspect-[4/3]"
              />
              <div className="p-3.5 sm:p-5 flex-1">
                <h3 className="font-serif text-base sm:text-xl font-medium text-[#171717]">
                  {fn.title}
                </h3>
                <p className="mt-1.5 sm:mt-2 text-xs sm:text-sm text-[#77716A] leading-relaxed line-clamp-3">
                  {fn.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Curated Inspiration */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 border-t border-[#E9E2D8]">
        <SectionHeading
          kicker="Visual Inspiration"
          title={`${config.name} Inspiration`}
          subtitle="Save your favourite aesthetics to share directly with your Utsava planner."
        />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
          {inspirationToShow.map((ev) => (
            <EventCard key={ev.id} event={ev} />
          ))}
        </div>
      </section>

      {/* Services Coordinated for this Event */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 border-t border-[#E9E2D8]">
        <SectionHeading
          kicker="End-to-End Coordination"
          title={`Key Services for ${config.name}`}
          subtitle="Our event team will help you choose and coordinate the right professionals for your celebration."
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {relatedServices.map((srv) => (
            <Link
              key={srv.slug}
              to={`/services/${srv.slug}`}
              className="group bg-[#FFFFFF] border border-[#E9E2D8] hover:border-[#C4A477] rounded-xl p-5 flex items-start justify-between gap-4 transition-colors"
            >
              <div>
                <h3 className="font-serif text-lg font-medium text-[#171717] group-hover:text-[#77716A] transition-colors">
                  {srv.fullTitle}
                </h3>
                <p className="mt-1.5 text-sm text-[#77716A] leading-relaxed">
                  {srv.shortDesc}
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-[#77716A] shrink-0 mt-1" />
            </Link>
          ))}
        </div>
      </section>

      {/* Managed Packages */}
      {config.packages && config.packages.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 border-t border-[#E9E2D8]">
          <SectionHeading
            kicker="Tailored Proposals"
            title={`${config.name} Planning Formats`}
            subtitle="Every proposal is customised around your Orai venue, guest count, and priorities after a quick consultation."
          />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {config.packages.map((pkg) => (
              <div
                key={pkg.name}
                className="bg-[#FFFFFF] border border-[#E9E2D8] rounded-xl p-6 flex flex-col justify-between gap-6"
              >
                <div>
                  <h3 className="font-serif text-2xl font-medium text-[#171717]">
                    {pkg.name}
                  </h3>
                  <p className="mt-2 text-sm text-[#77716A]">{pkg.scope}</p>
                  <p className="mt-4 pt-4 border-t border-[#E9E2D8] text-xs text-[#171717] leading-relaxed">
                    {pkg.highlights}
                  </p>
                </div>
                <Button
                  to={`/plan?type=${encodeURIComponent(config.eventTypeValue)}&ref=${encodeURIComponent(pkg.name)}`}
                  variant="secondary"
                  className="w-full"
                >
                  Request Custom Proposal
                </Button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Orai Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 border-t border-[#E9E2D8]">
        <SectionHeading
          kicker="Orai Demo Showcase"
          title="Venues & Professionals We Coordinate"
          subtitle="Demo showcase profiles — our planning desk verifies live dates and quotes directly for your enquiry."
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {DEMO_VENDORS.slice(0, 3).map((vendor) => (
            <VendorCard key={vendor.slug} vendor={vendor} />
          ))}
        </div>
      </section>
    </div>
  );
}
